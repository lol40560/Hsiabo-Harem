import { useState } from 'react';
import {
  formatTimeHHMM,
  getDayIndex,
  getEventsForDay,
  getUpcomingReminders,
  getVirtualDateParts,
  toAbsoluteMinute
} from '@hsiabo/game-core';
import { Bell, Calendar as CalIcon, CheckCircle2, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';

type ViewMode = 'day' | 'week' | 'month' | 'agenda';

const KIND_ACCENT: Record<string, string> = {
  class: '#9DBCD8',
  fixed: '#B5A3D1',
  story: '#E5A9BD',
  appointment: '#E5A9BD',
  invitation: '#E5A9BD',
  deadline: '#e58b88',
  task_issued: '#f0b860',
  opportunity: '#89cfa3'
};

export function CalendarView() {
  const gameState = useGameStore((s) => s.gameState);
  const attendClass = useGameStore((s) => s.attendClass);
  const executeBooking = useGameStore((s) => s.executeBooking);
  const cancelOrRescheduleBooking = useGameStore((s) => s.cancelOrRescheduleBooking);
  const declineCalendarEvent = useGameStore((s) => s.declineCalendarEvent);
  const rescheduleCalendarEvent = useGameStore((s) => s.rescheduleCalendarEvent);
  const attendSpecialCalendarEvent = useGameStore((s) => s.attendSpecialCalendarEvent);
  const waitTime = useGameStore((s) => s.waitTime);
  const openModal = useGameStore((s) => s.openModal);

  const curDay = gameState ? getDayIndex(gameState.virtualMinute) : 1;
  const [selectedDay, setSelectedDay] = useState(curDay);
  const [viewMode, setViewMode] = useState<ViewMode>('day');

  if (!gameState) return null;

  const reminders = getUpcomingReminders(gameState);
  const dayEvents = getEventsForDay(gameState, selectedDay);
  const dayParts = getVirtualDateParts(toAbsoluteMinute(selectedDay, 420));

  const renderEventRow = (ev: ReturnType<typeof getEventsForDay>[number]) => {
    const attended = gameState.calendar.attendedEventIds.includes(ev.id);
    const declined = gameState.calendar.declinedEventIds.includes(ev.id);
    const missed = gameState.calendar.missedEventIds.includes(ev.id);
    const isToday = ev.day === curDay;
    const stripeColor = KIND_ACCENT[ev.kind] ?? '#9DBCD8';

    return (
      <div
        key={ev.id}
        className="surface-paper"
        style={{
          padding: '10px 14px',
          borderLeft: `5px solid ${stripeColor}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
          opacity: declined ? 0.52 : 1
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 13, color: '#292638' }}>{formatTimeHHMM(ev.startMinute)}</strong>
            <strong style={{ fontSize: 14 }}>{ev.title}</strong>
            <span className="badge" style={{ background: stripeColor, color: '#292638', border: 'none' }}>
              {ev.kind}
            </span>
            {attended && (
              <span className="badge" style={{ background: '#89cfa3', color: '#1b2b20', border: 'none' }}>
                <CheckCircle2 size={11} /> 已完成
              </span>
            )}
            {missed && <span className="badge badge-warn" style={{ color: '#8a4f00', background: '#ffe5bc' }}>已錯過</span>}
            {declined && <span className="badge" style={{ color: '#5d5575', background: '#eadac4' }}>已婉拒</span>}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text-dark-muted)', marginTop: 3 }}>
            時長 {ev.durationMinutes} 分 {ev.effectiveLocation ? `· 地點：${ev.effectiveLocation}` : ''}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {ev.kind === 'class' && !attended && !missed && isToday && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => attendClass(ev.id)}>
              前往上課
            </button>
          )}
          {ev.sceneId && (ev.kind === 'opportunity' || ev.kind === 'notice') && !attended && isToday && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => attendSpecialCalendarEvent(ev.id)}
            >
              參與活動
            </button>
          )}
          {ev.kind === 'invitation' && !declined && !attended && (
            <>
              <button
                type="button"
                className="btn btn-ivory btn-sm"
                onClick={() => rescheduleCalendarEvent(ev.id, ev.day + 1, ev.startMinute)}
              >
                改期明日
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                style={{ color: '#7a2523' }}
                onClick={() => declineCalendarEvent(ev.id)}
              >
                婉拒
              </button>
            </>
          )}
          {ev.id.startsWith('booking.') && !attended && (
            <>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => executeBooking(ev.id.replace('booking.', ''))}
              >
                立即赴約
              </button>
              <button
                type="button"
                className="btn btn-ivory btn-sm"
                onClick={() =>
                  cancelOrRescheduleBooking(ev.id.replace('booking.', ''), {
                    day: ev.day + 1,
                    minuteOfDay: ev.startMinute
                  })
                }
              >
                改期
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                style={{ color: '#7a2523' }}
                onClick={() => cancelOrRescheduleBooking(ev.id.replace('booking.', ''))}
              >
                取消
              </button>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="calendar-view">
      {/* Planner Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div className="seg-tabs">
          {(['day', 'week', 'month', 'agenda'] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={`seg-tab ${viewMode === m ? 'active' : ''}`}
              onClick={() => setViewMode(m)}
            >
              {m === 'day' ? '日誌' : m === 'week' ? '週課表' : m === 'month' ? '月曆' : '議程'}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm" onClick={() => setSelectedDay((d) => Math.max(1, d - 1))}>
            <ChevronLeft size={14} />
          </button>
          <span className="badge badge-sakura">
            <CalIcon size={12} /> Day {selectedDay} · {dayParts.month}/{dayParts.dayOfMonth} {dayParts.weekdayZh}
          </span>
          <button type="button" className="btn btn-sm" onClick={() => setSelectedDay((d) => d + 1)}>
            <ChevronRight size={14} />
          </button>
          <button type="button" className="btn btn-sky btn-sm" onClick={() => setSelectedDay(curDay)}>
            回今日
          </button>
        </div>
      </div>

      {/* Time Advance + Homework Bar */}
      <div className="surface-glass" style={{ padding: '8px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <span style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Clock size={14} color="#9DBCD8" /> 推進時間：
        </span>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[5, 15, 30, 60].map((m) => (
            <button key={m} type="button" className="btn btn-sm" onClick={() => waitTime(m)}>
              +{m}m
            </button>
          ))}
          <button type="button" className="btn btn-sky btn-sm" onClick={() => openModal('annotation')}>
            Annotation 作業 ({gameState.annotation.workMinutesDone}/{gameState.annotation.baseWorkMinutes}m)
          </button>
        </div>
      </div>

      {reminders.length > 0 && (
        <div className="surface-glass" style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, color: 'var(--accent-sakura)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Bell size={13} /> 近期提醒：
          </span>
          {reminders.slice(0, 5).map((r) => (
            <span key={r.event.id} className="badge badge-warn">
              [{r.tier}] D{r.event.day} {r.event.title}
            </span>
          ))}
        </div>
      )}

      {viewMode === 'day' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {dayEvents.map(renderEventRow)}
        </div>
      )}

      {viewMode === 'week' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 8 }}>
          {Array.from({ length: 7 }, (_, i) => selectedDay + i).map((d) => {
            const p = getVirtualDateParts(toAbsoluteMinute(d, 420));
            const evs = getEventsForDay(gameState, d).filter((e) => e.kind !== 'free_window');
            return (
              <div key={d} className="surface-paper" style={{ padding: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <strong>D{d} {p.weekdayZh}</strong>
                  <button type="button" className="btn btn-ivory btn-sm" style={{ padding: '2px 7px' }} onClick={() => { setSelectedDay(d); setViewMode('day'); }}>
                    展開
                  </button>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-dark-muted)', display: 'flex', flexDirection: 'column', gap: 3 }}>
                  {evs.slice(0, 5).map((e) => (
                    <div key={e.id}>• {formatTimeHHMM(e.startMinute)} {e.title}</div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {viewMode === 'month' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 6 }}>
          {Array.from({ length: 28 }, (_, i) => Math.max(1, selectedDay - ((selectedDay - 1) % 7)) + i).map((d) => {
            const p = getVirtualDateParts(toAbsoluteMinute(d, 420));
            const evs = getEventsForDay(gameState, d).filter((e) => e.kind !== 'class' && e.kind !== 'free_window');
            const isCur = d === curDay;
            return (
              <button
                key={d}
                type="button"
                className="surface-paper"
                style={{
                  padding: 7,
                  textAlign: 'left',
                  cursor: 'pointer',
                  borderColor: isCur ? 'var(--accent-sakura-deep)' : undefined,
                  borderWidth: isCur ? 2 : 1,
                  background: p.isSchoolVacation ? '#e9f2fa' : undefined
                }}
                onClick={() => {
                  setSelectedDay(d);
                  setViewMode('day');
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700 }}>D{d} ({p.month}/{p.dayOfMonth})</div>
                <div style={{ fontSize: 10, color: 'var(--text-dark-muted)' }}>
                  {evs.length > 0 ? `${evs.length} 重點` : p.isSchoolVacation ? '長假' : '上學日'}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {viewMode === 'agenda' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {Array.from({ length: 14 }, (_, i) => curDay + i)
            .flatMap((d) => getEventsForDay(gameState, d))
            .filter((e) => e.kind !== 'class' && e.kind !== 'free_window')
            .slice(0, 20)
            .map((e) => (
              <div key={`${e.day}_${e.id}`} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ fontSize: 11, color: 'var(--accent-sakura)', fontWeight: 700 }}>Day {e.day}</span>
                {renderEventRow(e)}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
