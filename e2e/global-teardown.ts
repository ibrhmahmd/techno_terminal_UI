import { readdirSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { purgeRun, runIdFromLedgerFile } from './support/env'

const LEDGER_DIR = fileURLToPath(new URL('./.ledger/', import.meta.url))

/** Backstop for per-worker UI teardown: purge everything this run created, then drop its ledgers. */
export default async function globalTeardown() {
  const runId = process.env.E2E_RUN_ID
  if (!runId) return
  const counts = await purgeRun(runId)
  console.log(`e2e teardown: purged run ${runId}`, counts)
  let files: string[] = []
  try {
    files = readdirSync(LEDGER_DIR)
  } catch {
    return
  }
  for (const file of files) if (runIdFromLedgerFile(file) === runId) rmSync(`${LEDGER_DIR}${file}`)
}
