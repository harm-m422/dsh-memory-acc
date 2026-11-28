// dsh-memory-acc 的回归测试：零依赖，node 直接跑。
// 重点是 1.0.6 在 Windows/Desktop 上踩过的两个坑：
//   P0 多帧 zstd 日志只解第一帧（还不报错）→ 归档永远为空
//   P1 没有 HOME/DSH_HOME 时存储根落到 cwd → 记忆写进 profile 目录
import { mkdtempSync, writeFileSync, rmSync, mkdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as zlib from 'node:zlib'
import { spawnSync } from 'node:child_process'

const mod = await import('./index.js')
const { decodeLog, home, accRoot } = mod.__test

let pass = 0
let fail = 0
function check(name, ok, detail) {
  if (ok) { pass += 1; console.log('ok   ' + name + (detail ? '   [' + detail + ']' : '')) }
  else { fail += 1; console.log('FAIL ' + name + (detail ? '   [' + detail + ']' : '')) }
}

const box = mkdtempSync(join(tmpdir(), 'acc-test-'))
const frame = (text) => zlib.zstdCompressSync(Buffer.from(text))

// 1. 多帧：整段解压只回第一帧，decodeLog 必须把三帧都拼出来
const multi = join(box, 'multi.zst')
writeFileSync(multi, Buffer.concat([
  frame('{"type":"session","version":4}\n'),
  frame('{"type":"user/message","text":"hello"}\n'),
  frame('{"type":"assistant/message","text":"hi"}\n')
]))
// 注意：整段一次解压的行为**随 Node 版本变**——Node 24（Desktop 用的那个）
// 只回第一帧且不报错，Node 26 会走完所有帧。所以这里不断言「一定只回第一帧」，
// 只记录它这次的表现，真正的断言在下一行：decodeLog 必须三种情况下都拿全。
const singleLines = zlib.zstdDecompressSync(readFileSync(multi)).toString('utf8').split('\n').filter(Boolean).length
console.log('info 整段一次解压回放 ' + singleLines + ' 行（Node ' + process.version + '）')

const oldPath = process.env.PATH
process.env.PATH = '' // 让 zstd CLI 找不到，强制走兜底
const decoded = decodeLog(multi)
process.env.PATH = oldPath
check('decodeLog 拼出全部三帧', decoded.text.split('\n').filter((l) => l.trim()).length === 3, 'how=' + decoded.how)
check('decodeLog 记录走了哪条路', decoded.how === 'frames', decoded.how)

// 2. 尾部半帧（还在写入）要跳过，而不是整体失败
const torn = join(box, 'torn.zst')
const full = frame('{"type":"user/message","text":"a"}\n')
writeFileSync(torn, Buffer.concat([full, full.subarray(0, 9)]))
process.env.PATH = ''
const tornOut = decodeLog(torn)
process.env.PATH = oldPath
check('尾部半帧被跳过、前面的帧仍解出来', tornOut.text.includes('"text":"a"'), 'how=' + tornOut.how)

// 3. 没有 HOME / DSH_HOME 时，存储根必须是绝对路径且不在 cwd 里（模拟 Desktop）
const cwd = process.cwd()
const fakeProfile = join(box, 'profiles', 'desktop')
mkdirSync(fakeProfile, { recursive: true })
const savedHome = process.env.HOME
const savedDsh = process.env.DSH_HOME
delete process.env.HOME
delete process.env.DSH_HOME
process.chdir(fakeProfile)
const root = accRoot()
process.chdir(cwd)
if (savedHome !== undefined) process.env.HOME = savedHome
if (savedDsh !== undefined) process.env.DSH_HOME = savedDsh
check('存储根是绝对路径', root.startsWith('/'), root)
check('存储根不在 cwd（profile）里', !root.startsWith(fakeProfile), root)
check('home() 不会退化成相对路径 .', home() !== '.', home())

// 4. 真实会话日志：先拿 zstd CLI 做基准，再清空 PATH 逼 decodeLog 走「逐帧」，
//    两条路解出的内容必须一致。目录是 sessions/<workspace>/<session>/session.v4.jsonl.zstd。
const dshRoot = process.env.DSH_HOME ?? join(process.env.HOME ?? '', '.dsh')
const real = join(dshRoot, 'sessions')
let realLog = ''
try {
  const { readdirSync, statSync } = await import('node:fs')
  for (const ws of readdirSync(real)) {
    let inner = []
    try { inner = readdirSync(join(real, ws)) } catch { continue }
    for (const session of inner) {
      const candidate = join(real, ws, session, 'session.v4.jsonl.zstd')
      try { if (statSync(candidate).size > 0) { realLog = candidate; break } } catch { /* 下一个 */ }
    }
    if (realLog !== '') break
  }
} catch { /* 没有 sessions 目录 */ }

const hasZstd = spawnSync('zstd', ['--version']).status === 0
if (realLog !== '' && hasZstd) {
  const expected = spawnSync('zstd', ['-dc', realLog], { maxBuffer: 512 * 1024 * 1024 }).stdout.toString('utf8')
  const expectedLines = expected.split('\n').filter((l) => l.trim()).length
  process.env.PATH = ''
  const got = decodeLog(realLog)
  process.env.PATH = oldPath
  const gotLines = got.text.split('\n').filter((l) => l.trim()).length
  check('真实日志：逐帧解码与 zstd CLI 结果一致', gotLines === expectedLines && got.text === expected, 'how=' + got.how + ' lines=' + gotLines)
  check('真实日志：确实走了逐帧路径', got.how === 'frames', got.how)
} else {
  console.log('skip 真实日志对照（log=' + (realLog || 'none') + ' zstd=' + hasZstd + '）')
}

rmSync(box, { recursive: true, force: true })
console.log(`\n${pass} passed, ${fail} failed, ${pass + fail} total`)
process.exit(fail === 0 ? 0 : 1)
