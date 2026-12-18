import json
from urllib.parse import urlsplit

from django.http import StreamingHttpResponse
from rest_framework.decorators import api_view, parser_classes
from rest_framework.response import Response

from host_management.models import ManagedHost
from system_management.services import record_operation_log
from ..services.fierfly import BridgeUnavailable, bridge_request, register_host, server_id, upstream_path, validate_route
from .common import terminal_permission_required


@api_view(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'])
@parser_classes([])
@terminal_permission_required
def fierfly_proxy(request, path):
    origin = request.headers.get('Origin')
    if origin and urlsplit(origin).netloc != request.get_host():
        return Response({'error': '不允许跨站桌面请求'}, status=403)
    if request.headers.get('Sec-Fetch-Site') == 'cross-site':
        return Response({'error': '不允许跨站桌面请求'}, status=403)
    try:
        host = validate_route(request.user.pk, path, request.method)
        if path == 'host':
            return Response({'success': True, 'data': {'username': request.user.username, 'hostname': '运维平台', 'platform': 'web'}})
        if path == 'servers/notice':
            return Response({'damagedList': None, 'locked': None, 'secretStore': None})
        if path == 'fleet/overview':
            with bridge_request(request.user.pk, '/api/fleet/overview') as response:
                if response.status != 200:
                    raise BridgeUnavailable('主机总览暂不可用')
                data = json.load(response)['data']
            known = {item['id']: item for item in data['servers']}
            data['servers'] = [known.get(server_id(request.user.pk, host.pk), {
                'id': server_id(request.user.pk, host.pk), 'name': host.name,
                'host': host.public_ip or host.private_ip, 'port': host.port,
                'status': 'disconnected', 'tags': [],
            }) for host in ManagedHost.objects.exclude(os='windows')]
            entries = data['servers']
            connected = sum(item['status'] == 'connected' for item in entries)
            cpu = [item['cpu']['usedPercent'] for item in entries if item.get('cpu', {}).get('usedPercent') is not None]
            data['totals'] = {'total': len(entries), 'connected': connected, 'disconnected': len(entries) - connected,
                              'avgCpuPercent': round(sum(cpu) / len(cpu), 1) if cpu else None}
            for field, block, key in (('totalMemoryMb', 'memory', 'totalMb'), ('usedMemoryMb', 'memory', 'usedMb'),
                                      ('totalDiskGb', 'disk', 'totalGb'), ('usedDiskGb', 'disk', 'usedGb')):
                data['totals'][field] = sum(item.get(block, {}).get(key, 0) for item in entries)
            return Response({'success': True, 'data': data})
        if path == 'servers' and request.method == 'GET':
            # Host credentials stay server-side. Register only the host being opened.
            result = []
            for item in ManagedHost.objects.exclude(os='windows'):
                result.append({'id': server_id(request.user.pk, item.pk), 'name': item.name,
                               'host': item.public_ip or item.private_ip, 'port': item.port,
                               'username': item.login_user, 'authMethod': 'privateKey' if item.private_key else 'password',
                               'state': None})
            with bridge_request(request.user.pk, '/api/servers') as response:
                if response.status == 200:
                    states = {item['id']: item.get('state') for item in json.load(response)}
                    for item in result:
                        item['state'] = states.get(item['id'])
            return Response(result)
        if host is not None:
            register_host(request.user.pk, host)
        # Use the raw stream, preserving multipart boundaries and avoiding request.data parsing.
        body = None
        if request.method not in ('GET', 'HEAD'):
            length = int(request.META.get('CONTENT_LENGTH') or 0)
            if length > 512 * 1024 * 1024:
                return Response({'error': '上传超过 512 MiB 上限'}, status=413)
            body = request._request.read(512 * 1024 * 1024 + 1)
            if len(body) > 512 * 1024 * 1024:
                return Response({'error': '上传超过 512 MiB 上限'}, status=413)
            body = body or None
        response = bridge_request(request.user.pk, upstream_path(path, request.META.get('QUERY_STRING', '')),
                                  request.method, body, request.content_type and request.META.get('CONTENT_TYPE'))
        if request.method not in ('GET', 'HEAD') and not path.startswith('sessions/'):
            record_operation_log(request, 'Fierfly', '操作成功' if response.status < 400 else '操作失败',
                                 host.name if host else '桌面设置', f'{request.method} {path}')
        def chunks():
            try:
                while chunk := response.read(64 * 1024):
                    yield chunk
            finally:
                response.close()
        result = StreamingHttpResponse(chunks(), status=response.status, content_type=response.headers.get('Content-Type', 'application/json'))
        for header in ('Content-Disposition', 'Content-Length'):
            if response.headers.get(header):
                result[header] = response.headers[header]
        result['Cache-Control'] = 'no-store'
        return result
    except PermissionError as error:
        return Response({'error': str(error)}, status=403)
    except ManagedHost.DoesNotExist:
        return Response({'error': '主机不存在'}, status=404)
    except (ValueError, TypeError):
        return Response({'error': '桌面请求或主机配置无效'}, status=400)
    except BridgeUnavailable as error:
        return Response({'error': str(error)}, status=503)
