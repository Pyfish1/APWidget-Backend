
import {mkdir, writeFile, rm} from "node:fs/promises"

const FEED_URL = "https://s3-ap-southeast-1.amazonaws.com/open-ws/weektimetable";
const MIN_ROWS = 10000
const DATA_DIR = "data"

const res = await fetch(FEED_URL)

if (!res.ok) {
    throw new Error(`[${res.status}] Error downloading timetable`)
}

const rows = await res.json()
if (!Array.isArray(rows) || rows.length <= MIN_ROWS) {
    throw new Error("Malformed timetable")
}

const byIntake = new Map();
for (const row of rows) {
    if (row.INTAKE == null) continue 
    const intake = row.INTAKE.trim().toUpperCase()
    if (!/^[A-Z-\d()]+$/.test(intake)) {
        console.warn(`Malformed Intake code ${intake}`)
        continue
    }
    if (!byIntake.has(intake)) byIntake.set(intake, [])
    byIntake.get(intake).push(row)
}

await rm(DATA_DIR, {recursive: true, force: true})
await mkdir(DATA_DIR, {force: true})
for (const [intake, list] of byIntake) {
    const data = []
    for (const row of list) {
        const concise = {
            MODULE_NAME : row.MODULE_NAME,
            ROOM : row.ROOM,
            DATESTAMP_ISO : row.DATESTAMP_ISO,
            TIME_FROM_ISO: row.TIME_FROM_ISO,
            TIME_TO_ISO: row.TIME_TO_ISO,
            GROUPING: row.GROUPING,
        }
        data.push(concise)
    }

    const json = JSON.stringify(data) 
    await writeFile(`${DATA_DIR}/${intake}.json`, json)
}

console.log(`Wrote ${byIntake.size} intake files`)