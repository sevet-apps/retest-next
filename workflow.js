import {findFixture, candidates, docs} from './data/fixtures.js'
import {sources} from './data/sources.js'

export const taskKey = 'retest.next.tasks.v1'

export function compare(id, sample) {
  const found = candidates.find(row => row.sample === sample)
  if (!found) return {error:'Choose a sample from the January report.'}
  const owner = findFixture(found.fixture)
  if (owner.id !== id) return {owner, error:'Sample rejected. This result belongs to '+owner.name+' ('+owner.id+').'}
  return {owner, row:found}
}

export function validTask(task) {
  const f = findFixture(task?.fixture)
  if (!f?.needsTask || f.name !== task.room || !Number.isFinite(Date.parse(task.created))) return false
  if (task.confirmed && !Number.isFinite(Date.parse(task.confirmed))) return false
  return task.sample ? !!compare(f.id,task.sample).row : !task.confirmed
}

export function loadTasks(storage) {
  const saved = JSON.parse(storage.getItem(taskKey) || '[]')
  if (!Array.isArray(saved)) throw Error('Unreadable task list')
  return saved.filter(validTask)
}

export function updateTask(storage,id,action,sample) {
  const f = findFixture(id)
  if (!f?.needsTask) throw Error('No follow-up task for this fixture.')
  const list = loadTasks(storage)
  let task = list.find(t => t.fixture === id)
  const now = new Date().toISOString()
  if (action === 'create-with-sample' && !task) {
    // A trace preview is read-only. Validate before persisting either part.
    const match=compare(id,sample)
    if (!match.row) throw Error(match.error)
    list.push({fixture:f.id,room:f.name,created:now,sample:match.row.sample})
  } else if (action === 'create' && !task) {
    task = {fixture:f.id,room:f.name,created:now}
    list.push(task)
  } else if (action === 'reset') {
    if (task) list.splice(list.indexOf(task),1)
  } else {
    if (!task || task.confirmed) throw Error('Task unavailable. Reopen the record.')
    if (action === 'attach') {
      const match = compare(id,sample)
      if (!match.row) throw Error(match.error)
      task.sample = match.row.sample
    } else if (action === 'detach') delete task.sample
    else if (action === 'confirm' && sample && sample === task.sample && compare(id,sample).row) task.confirmed = now
    else throw Error('Review the attached sample first.')
  }
  storage.setItem(taskKey, JSON.stringify(list))
  return list
}

export function exportRecord(task) {
  return exportRecords([task])
}

// Use one header, even when a staff member exports several completed tasks.
// Reject the entire selection if any sample has not been confirmed.
export function exportRecords(selection) {
  if (!selection.length) throw Error('Confirm a matching sample before export.')
  const rows = [['school','room','fixture_id','sample_date','sample_id','lead_ppb','stage','report','page','source','district_crosswalk','onsite_lab_id','lab_source','raw_ppb','final_district_status','location_precision','demo_created_utc','demo_confirmed_utc']]
  for(const task of selection) appendFixture(rows,task)
  return rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n'
}

function appendFixture(rows,task) {
  if (!validTask(task) || !task.confirmed) throw Error('Confirm the matching sample before export.')
  const f = findFixture(task.fixture)
  for (const t of f.tests) rows.push(['Longfellow Elementary, Pasco WA',f.name,f.id,t.date,t.sample,t.ppb,t.stage,docs[t.doc],t.page,
    sources[t.doc]+'#page='+t.page,sources.plan+'#page='+f.page,t.lab || '',t.lab ? sources.jan+'#page=5' : '',t.raw || t.ppb,f.finalStatus,'Room only on 2016 plan',new Date(task.created).toISOString(),new Date(task.confirmed).toISOString()])
}
