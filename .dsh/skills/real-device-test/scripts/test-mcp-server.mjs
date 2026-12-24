// 实机测试本地 stdio MCP 服务器：无网络，通过换行分隔 JSON-RPC 2.0 提供确定性工具 ping_mcp。
import { createInterface } from 'node:readline';

const rl = createInterface({ input: process.stdin, crlfDelay: Number.POSITIVE_INFINITY });

/** 发送一条 JSON-RPC 2.0 消息到 stdout。 */
function send(payload) {
  process.stdout.write(`${JSON.stringify(payload)}\n`);
}

rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    return;
  }
  if (req.id === undefined || req.id === null) return;

  switch (req.method) {
    case 'initialize':
      send({
        jsonrpc: '2.0',
        id: req.id,
        result: {
          protocolVersion: req.params?.protocolVersion ?? '2025-03-26',
          capabilities: { tools: {} },
          serverInfo: { name: 'rdt-mcp', version: '1.0.0' },
        },
      });
      break;
    case 'ping':
      send({ jsonrpc: '2.0', id: req.id, result: {} });
      break;
    case 'tools/list':
      send({
        jsonrpc: '2.0',
        id: req.id,
        result: {
          tools: [
            {
              name: 'ping_mcp',
              description: 'Echo text through the isolated RDT MCP server.',
              inputSchema: {
                type: 'object',
                properties: {
                  text: { type: 'string', description: 'Text to echo back' },
                },
                required: ['text'],
              },
            },
          ],
        },
      });
      break;
    case 'tools/call': {
      if (req.params?.name === 'ping_mcp') {
        const text = String(req.params?.arguments?.text ?? '');
        send({
          jsonrpc: '2.0',
          id: req.id,
          result: {
            content: [{ type: 'text', text: `pong:${text}` }],
          },
        });
      } else {
        send({
          jsonrpc: '2.0',
          id: req.id,
          error: { code: -32601, message: `Unknown tool: ${String(req.params?.name)}` },
        });
      }
      break;
    }
    default:
      send({
        jsonrpc: '2.0',
        id: req.id,
        error: { code: -32601, message: `Method not found: ${String(req.method)}` },
      });
      break;
  }
});
