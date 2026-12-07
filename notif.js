import { fmtDateTime } from '../dates'
export function notifText(n, t) {
  const d = n.data || {}
  return t(`nt.${n.type}`, {
    when: fmtDateTime(d.slot_start), old: fmtDateTime(d.old_start), new: fmtDateTime(d.new_start),
    name: d.student_name, level: d.level, count: d.count, reason: d.reason, status: d.status ? t(`st.${d.status}`) : '',
  })
}
