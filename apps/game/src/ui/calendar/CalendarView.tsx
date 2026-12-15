import { useState } from 'react';
import {
  formatTimeHHMM,
  getDayIndex,
  getEventsForDay,
  getUpcomingReminders,
  getVirtualDateParts,
  toAbsoluteMinute
} from '@hsiabo/game-core';
import { Bell, BookOpenCheck, Calendar as CalIcon, CheckCircle2, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { SakuraMeter, SakuraTabs } from '../components/sakura';
import {
  isSpoilerCalendarEvent,
  localizeCalendarKind,
  localizeEventTitle,
  localizeMapName
} from '../hudLocalization';

type ViewMode = 'day' | 'week' | 'month' | 'agenda';

const KIND_ACCENT: Record<string, string> = {
  class: '#9DBCD8',
  fixed: '#B5A3D1',
  story: '#E5A9BD',
  appointment: '#E5A9BD',
  invitation: '#E5A9BD',
  deadline: '#e58b88',
  task_issued: '#E8C65B',
  opportunity: '#89cfa3',
  notice: '#9DBCD8'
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

  const reminders = getUpcomingReminders(gameState).filter(
    (r) => !isSpoilerCalendarEvent(gameState, r.event)
  );
  const rawDayEvents = getEventsForDay(gameState, selectedDay);
  const dayEvents = rawDayEvents.filter(
    (ev) => ev.kind !== 'free_window' && !isSpoilerCalendarEvent(gameState, ev)
  );
  const dayParts = getVirtualDateParts(toAbsoluteMinute(selectedDay, 420));
  const annPct = Math.min(
    100,
    Math.round((gameState.annotation.workMinutesDone / Math.max(1, gameState.annotation.baseWorkMinutes)) * 100)
  );

  const renderEventRow = (ev: ReturnType<typeof getEventsForDay>[number]) => {
    const attended = gameState.calendar.attendedEventIds.includes(ev.id);
    const declined = gameState.calendar.declinedEventIds.includes(ev.id);
    const missed = gameState.calendar.missedEventIds.includes(ev.id);
    const isToday = ev.day === curDay;
    const stripeColor = KIND_ACCENT[ev.kind] ?? '#9DBCD8';
    const localizedTitle = localizeEventTitle(ev);
    const localizedKind = localizeCalendarKind(ev.kind);
    const localizedLoc = ev.effectiveLocation ? localizeMapName(ev.effectiveLocation) : null;

    return (
      <div
        key={ev.id}
        className={`planner-timeline-row ${attended ? 'is-done' : ''} ${declined ? 'is-declined' : ''}`}
      >
        <div className="planner-time-gutter num-tabular">
          <span className="planner-time-start">{formatTimeHHMM(ev.startMinute)}</span>
          {ev.durationMinutes > 0 && (
            <span className="planner-time-dur">{ev.durationMinutes}m</span>
          )}
        </div>

        <div className="planner-dot-col" aria-hidden="true">
          <span className="planner-kind-dot" style={{ background: stripeColor }} />
        </div>

        <div className="planner-row-main">
          <div className="planner-row-title-line">
            <strong className="planner-row-title">{localizedTitle}</strong>
            <span className="planner-kind-tag" style={{ borderColor: stripeColor }}>
              {localizedKind}
            </span>
            {attended && (
              <span className="planner-stamp is-done">
                <CheckCircle2 size={11} /> 已完成
              </span>
            )}
            {missed && <span className="planner-stamp is-missed">已錯過</span>}
            {declined && <span className="planner-stamp is-declined">已婉拒</span>}
          </div>
          {localizedLoc && <div className="planner-row-sub">地點：{localizedLoc}</div>}
        </div>

        <div className="planner-row-actions">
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
    <div className="planner-root" data-testid="calendar-view">
      {/* Notebook Header Bar */}
      <div className="planner-header">
        <SakuraTabs
          ariaLabel="行事曆檢視模式"
          activeId={viewMode}
          onSelect={setViewMode}
          items={[
            { id: 'day', label: '日誌' },
            { id: 'week', label: '週課表' },
            { id: 'month', label: '月曆' },
            { id: 'agenda', label: '近期重點' }
          ]}
        />

        <div className="planner-date-nav num-tabular">
          <button
            type="button"
            className="btn btn-sm"
            aria-label="前一天"
            onClick={() => setSelectedDay((d) => Math.max(1, d - 1))}
          >
            <ChevronLeft size={14} />
          </button>
          <div className="planner-date-badge">
            <CalIcon size={13} />
            <strong>Day {selectedDay}</strong>
            <span>
              {dayParts.month}/{dayParts.dayOfMonth} {dayParts.weekdayZh}
            </span>
            <span className="planner-semester-pill">{dayParts.phaseLabelZh}</span>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            aria-label="後一天"
            onClick={() => setSelectedDay((d) => d + 1)}
          >
            <ChevronRight size={14} />
          </button>
          <button type="button" className="btn btn-sky btn-sm" onClick={() => setSelectedDay(curDay)}>
            回今日
          </button>
        </div>
      </div>

      {/* Study & Time Strip */}
      <div className="planner-utility-strip">
        <div className="planner-time-controls">
          <span className="planner-util-label">
            <Clock size={13} /> 待機推進
          </span>
          {[5, 15, 30, 60].map((m) => (
            <button key={m} type="button" className="btn btn-sm" onClick={() => waitTime(m)}>
              +{m}m
            </button>
          ))}
        </div>

        <button
          type="button"
          className="planner-annotation-chip"
          onClick={() => openModal('annotation')}
        >
          <BookOpenCheck size={14} />
          <span>Annotation 本週作業</span>
          <SakuraMeter value={annPct} max={100} label="文學標註作業進度" compact tone="sky" />
          <span className="num-tabular">
            ({gameState.annotation.workMinutesDone}/{gameState.annotation.baseWorkMinutes}m)
          </span>
        </button>
      </div>

      {reminders.length > 0 && (
        <div className="planner-reminders-strip">
          <span className="planner-reminders-title">
            <Bell size={13} /> 截止與提醒
          </span>
          {reminders.slice(0, 5).map((r) => (
            <span key={r.event.id} className="badge badge-warn">
              D{r.event.day} · {localizeEventTitle(r.event)}
            </span>
          ))}
        </div>
      )}

      {/* Day Timeline View */}
      {viewMode === 'day' && (
        <div className="planner-timeline-sheet">
          {dayEvents.length === 0 ? (
            <div className="planner-empty">這一天沒有固定排程，可自由探索或安排外出。</div>
          ) : (
            dayEvents.map(renderEventRow)
          )}
        </div>
      )}

      {/* Week Timetable Grid */}
      {viewMode === 'week' && (
        <div className="planner-week-grid">
          {Array.from({ length: 7 }, (_, i) => selectedDay + i).map((d) => {
            const p = getVirtualDateParts(toAbsoluteMinute(d, 420));
            const evs = getEventsForDay(gameState, d).filter(
              (e) => e.kind !== 'free_window' && !isSpoilerCalendarEvent(gameState, e)
            );
            const isToday = d === curDay;
            return (
              <div key={d} className={`planner-week-col ${isToday ? 'is-today' : ''}`}>
                <div className="planner-week-col-head">
                  <strong className="num-tabular">
                    D{d} {p.weekdayZh}
                  </strong>
                  <button
                    type="button"
                    className="btn btn-ivory btn-sm"
                    style={{ padding: '2px 7px' }}
                    onClick={() => {
                      setSelectedDay(d);
                      setViewMode('day');
                    }}
                  >
                    詳情
                  </button>
                </div>
                <div className="planner-week-items">
                  {evs.length === 0 ? (
                    <span className="planner-week-free">自由安排</span>
                  ) : (
                    evs.slice(0, 6).map((e) => (
                      <div key={e.id} className="planner-week-item">
                        <span
                          className="planner-kind-dot"
                          style={{ background: KIND_ACCENT[e.kind] ?? '#9DBCD8' }}
                        />
                        <span className="num-tabular">{formatTimeHHMM(e.startMinute)}</span>
                        <span className="planner-week-item-title">{localizeEventTitle(e)}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Month Mini-Grid */}
      {viewMode === 'month' && (
        <div className="planner-month-grid">
          {Array.from({ length: 28 }, (_, i) => Math.max(1, selectedDay - ((selectedDay - 1) % 7)) + i).map(
            (d) => {
              const p = getVirtualDateParts(toAbsoluteMinute(d, 420));
              const evs = getEventsForDay(gameState, d).filter(
                (e) => e.kind !== 'class' && e.kind !== 'free_window' && !isSpoilerCalendarEvent(gameState, e)
              );
              const isCur = d === curDay;
              return (
                <button
                  key={d}
                  type="button"
                  className={`planner-month-cell ${isCur ? 'is-today' : ''} ${
                    p.isSchoolVacation ? 'is-vacation' : ''
                  }`}
                  onClick={() => {
                    setSelectedDay(d);
                    setViewMode('day');
                  }}
                >
                  <div className="planner-month-date num-tabular">
                    D{d} ({p.month}/{p.dayOfMonth})
                  </div>
                  <div className="planner-month-note">
                    {evs.length > 0 ? `${evs.length} 項重點` : p.isSchoolVacation ? '長假' : '上學日'}
                  </div>
                </button>
              );
            }
          )}
        </div>
      )}

      {/* Agenda View */}
      {viewMode === 'agenda' && (
        <div className="planner-timeline-sheet">
          {Array.from({ length: 14 }, (_, i) => curDay + i)
            .flatMap((d) => getEventsForDay(gameState, d))
            .filter(
              (e) => e.kind !== 'class' && e.kind !== 'free_window' && !isSpoilerCalendarEvent(gameState, e)
            )
            .slice(0, 20)
            .map((e) => (
              <div key={`${e.day}_${e.id}`} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <span className="planner-agenda-day num-tabular">Day {e.day}</span>
                {renderEventRow(e)}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
