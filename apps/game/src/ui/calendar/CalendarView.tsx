import { useState } from 'react';
import {
  formatTimeHHMM,
  getDayIndex,
  getEventsForDay,
  getUpcomingReminders,
  getVirtualDateParts,
  toAbsoluteMinute
} from '@hsiabo/game-core';
import { useGameStore } from '../../store/useGameStore';

type ViewMode = 'day' | 'week' | 'month' | 'agenda';

export function CalendarView() {
  const gameState = useGameStore((s) => s.gameState);
  const attendClass = useGameStore((s) => s.attendClass);
  const executeBooking = useGameStore((s) => s.executeBooking);
  const cancelOrRescheduleBooking = useGameStore((s) => s.cancelOrRescheduleBooking);
  const declineCalendarEvent = useGameStore((s) => s.declineCalendarEvent);
  const rescheduleCalendarEvent = useGameStore((s) => s.rescheduleCalendarEvent);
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

    return (
      <div
        key={ev.id}
        className="card"
        style={{
          padding: 10,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
          opacity: declined ? 0.55 : 1
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span className="badge">{formatTimeHHMM(ev.startMinute)}</span>
            <strong>{ev.title}</strong>
            <span className="badge">{ev.kind}</span>
            {attended && <span className="badge" style={{ borderColor: '#7be098', color: '#bfffcf' }}>已完成</span>}
            {missed && <span className="badge badge-warn">已錯過</span>}
            {declined && <span className="badge">已婉拒</span>}
          </div>
          <div style={{ fontSize: 11, color: '#cfc8de', marginTop: 4 }}>
            時長：{ev.durationMinutes}m {ev.effectiveLocation ? `· 地點：${ev.effectiveLocation}` : ''}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {ev.kind === 'class' && !attended && !missed && isToday && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => attendClass(ev.id)}>
              去上課
            </button>
          )}
          {ev.kind === 'invitation' && !declined && !attended && (
            <>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => rescheduleCalendarEvent(ev.id, ev.day + 1, ev.startMinute)}
              >
                改期至明日
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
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
                className="btn btn-sm"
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
                onClick={() => cancelOrRescheduleBooking(ev.id.replace('booking.', ''))}
              >
                取消預約
              </button>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="calendar-view">
      {/* Navigation & View Switcher */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', gap: 6 }}>
          {(['day', 'week', 'month', 'agenda'] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={`btn btn-sm ${viewMode === m ? 'btn-primary' : ''}`}
              onClick={() => setViewMode(m)}
            >
              {m === 'day' ? '日檢視' : m === 'week' ? '週檢視' : m === 'month' ? '月曆' : '議程'}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button type="button" className="btn btn-sm" onClick={() => setSelectedDay((d) => Math.max(1, d - 1))}>
            ◀ 上一日
          </button>
          <span className="badge">
            Day {selectedDay} · {dayParts.month}/{dayParts.dayOfMonth} {dayParts.weekdayZh}
          </span>
          <button type="button" className="btn btn-sm" onClick={() => setSelectedDay((d) => d + 1)}>
            下一日 ▶
          </button>
          <button type="button" className="btn btn-sky btn-sm" onClick={() => setSelectedDay(curDay)}>
            回今日 (D{curDay})
          </button>
        </div>
      </div>

      {/* Quick Wait Controls */}
      <div className="card" style={{ padding: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <span style={{ fontSize: 12 }}>快速等待推進虛擬時間：</span>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[5, 15, 30, 60].map((m) => (
            <button key={m} type="button" className="btn btn-sm" onClick={() => waitTime(m)}>
              +{m} 分鐘
            </button>
          ))}
          <button type="button" className="btn btn-sm" onClick={() => openModal('annotation')}>
            Annotation 進度 ({gameState.annotation.workMinutesDone}/{gameState.annotation.baseWorkMinutes}m)
          </button>
        </div>
      </div>

      {/* Upcoming Reminders */}
      {reminders.length > 0 && (
        <div className="card" style={{ padding: 10 }}>
          <strong style={{ fontSize: 12, color: 'var(--accent-sakura)' }}>
            ⏰ 7日 / 3日 / 1日 / 1小時提醒
          </strong>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
            {reminders.slice(0, 6).map((r) => (
              <span key={r.event.id} className="badge badge-warn">
                [{r.tier}] D{r.event.day} {r.event.title}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* View Body */}
      {viewMode === 'day' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {dayEvents.map(renderEventRow)}
        </div>
      )}

      {viewMode === 'week' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
          {Array.from({ length: 7 }, (_, i) => selectedDay + i).map((d) => {
            const p = getVirtualDateParts(toAbsoluteMinute(d, 420));
            const evs = getEventsForDay(gameState, d).filter((e) => e.kind !== 'free_window');
            return (
              <div key={d} className="card" style={{ padding: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <strong>D{d} ({p.weekdayZh})</strong>
                  <button type="button" className="btn btn-sm" style={{ padding: '2px 6px' }} onClick={() => { setSelectedDay(d); setViewMode('day'); }}>
                    詳情
                  </button>
                </div>
                <div style={{ fontSize: 11, color: '#cfc8de', display: 'flex', flexDirection: 'column', gap: 3 }}>
                  {evs.slice(0, 5).map((e) => (
                    <div key={e.id}>• {formatTimeHHMM(e.startMinute)} {e.title}</div>
                  ))}
                  {evs.length > 5 && <div>+ 另外 {evs.length - 5} 項</div>}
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
                className="card"
                style={{
                  padding: 6,
                  textAlign: 'left',
                  cursor: 'pointer',
                  borderColor: isCur ? 'var(--accent-sakura)' : 'var(--border-subtle)',
                  background: p.isSchoolVacation ? 'rgba(157,188,216,0.12)' : undefined
                }}
                onClick={() => {
                  setSelectedDay(d);
                  setViewMode('day');
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700 }}>
                  D{d} ({p.month}/{p.dayOfMonth})
                </div>
                <div style={{ fontSize: 10, color: '#cfc8de' }}>
                  {evs.length > 0 ? `${evs.length} 特別事項` : p.isSchoolVacation ? '假期' : '平日課表'}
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
                <span style={{ fontSize: 11, color: 'var(--accent-sky)' }}>Day {e.day}</span>
                {renderEventRow(e)}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
