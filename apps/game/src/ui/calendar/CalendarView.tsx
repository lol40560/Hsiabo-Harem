import { useEffect, useState } from 'react';
import {
  formatTimeHHMM,
  getDayIndex,
  getEventsForDay,
  getMinuteOfDay,
  getUpcomingReminders,
  getVirtualDateParts,
  toAbsoluteMinute,
  type ResolvedCalendarEvent
} from '@hsiabo/game-core';
import {
  Bell,
  BookOpenCheck,
  Calendar as CalIcon,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Sparkles
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { SakuraMeter, SakuraTabs } from '../components/sakura';
import {
  isSpoilerCalendarEvent,
  localizeCalendarKind,
  localizeEventTitle,
  localizeMapName
} from '../hudLocalization';
import './calendar-diary.css';

type ViewMode = 'day' | 'week' | 'month' | 'agenda';

const KIND_ACCENT: Record<string, string> = {
  class: '#4e769b',
  fixed: '#6b5692',
  story: '#b86784',
  appointment: '#b86784',
  invitation: '#b86784',
  deadline: '#c94e4c',
  task_issued: '#9b7718',
  opportunity: '#246841',
  notice: '#4e769b'
};

function getEventStatusInfo(
  gameState: NonNullable<ReturnType<typeof useGameStore.getState>['gameState']>,
  ev: ResolvedCalendarEvent,
  curDay: number
): {
  key: 'done' | 'declined' | 'missed' | 'active' | 'deadline' | 'upcoming';
  label: string;
} {
  const attended = gameState.calendar.attendedEventIds.includes(ev.id);
  const declined = gameState.calendar.declinedEventIds.includes(ev.id);
  const missed = gameState.calendar.missedEventIds.includes(ev.id);

  if (attended) return { key: 'done', label: '已完成' };
  if (declined) return { key: 'declined', label: '已婉拒' };
  if (missed) return { key: 'missed', label: '已錯過' };
  if (ev.kind === 'deadline') return { key: 'deadline', label: '重要截止' };

  const isOngoing =
    ev.day === curDay &&
    gameState.virtualMinute >= ev.absStartMinute &&
    gameState.virtualMinute < ev.absEndMinute;
  if (isOngoing) return { key: 'active', label: '進行中' };
  return { key: 'upcoming', label: '待進行' };
}

function getSegmentTitle(startMinute: number): '早晨' | '午前' | '午後' | '放學與傍晚' {
  if (startMinute < 480) return '早晨';
  if (startMinute < 720) return '午前';
  if (startMinute < 960) return '午後';
  return '放學與傍晚';
}

export interface CalendarViewProps {
  compact?: boolean;
}

export function CalendarView({ compact = false }: CalendarViewProps) {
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
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [showWaitDrawer, setShowWaitDrawer] = useState(false);

  const rawDayEvents = gameState ? getEventsForDay(gameState, selectedDay) : [];
  const dayEvents = gameState
    ? rawDayEvents.filter((ev) => ev.kind !== 'free_window' && !isSpoilerCalendarEvent(gameState, ev))
    : [];

  useEffect(() => {
    if (dayEvents.length > 0 && !dayEvents.some((e) => e.id === selectedEventId)) {
      setSelectedEventId(dayEvents[0].id);
    } else if (dayEvents.length === 0) {
      setSelectedEventId(null);
    }
  }, [selectedDay, dayEvents.length]);

  if (!gameState) return null;

  const localTime = (minute:number, day:number) => {
    const inJapan = gameState.inJapan && day >= (gameState.japanDepartDay ?? curDay) && day < (gameState.japanReturnDay ?? Infinity);
    return formatTimeHHMM((minute + (inJapan ? 60 : 0)) % 1440);
  };
  const reminders = getUpcomingReminders(gameState).filter(
    (r) => !isSpoilerCalendarEvent(gameState, r.event)
  );
  const dayParts = getVirtualDateParts(toAbsoluteMinute(selectedDay, 420));
  const annPct = Math.min(
    100,
    Math.round((gameState.annotation.workMinutesDone / Math.max(1, gameState.annotation.baseWorkMinutes)) * 100)
  );

  const selectedEvent = dayEvents.find((e) => e.id === selectedEventId) ?? dayEvents[0] ?? null;

  // Compute Monday-aligned week start for selectedDay
  const mondayOffset = dayParts.weekdayIndex === 0 ? 6 : dayParts.weekdayIndex - 1;
  const weekStartDay = Math.max(1, selectedDay - mondayOffset);

  const renderEventActions = (ev: ResolvedCalendarEvent) => {
    const status = getEventStatusInfo(gameState, ev, curDay);
    const isToday = ev.day === curDay;
    const isDoneOrClosed = status.key === 'done' || status.key === 'declined' || status.key === 'missed';

    return (
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
        {ev.kind === 'class' && !isDoneOrClosed && isToday && (() => {
          const canAttendNow =
            gameState.virtualMinute >= ev.absStartMinute - 15 &&
            gameState.virtualMinute < ev.absEndMinute;
          return canAttendNow ? (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => attendClass(ev.id)}>
              前往上課
            </button>
          ) : (
            <span className="s3-diary-stamp is-active num-tabular">
              {gameState.virtualMinute < ev.absStartMinute - 15
                ? `將於 ${localTime(ev.startMinute,ev.day)} 開課`
                : '本節時段已結束'}
            </span>
          );
        })()}

        {ev.sceneId && (ev.kind === 'opportunity' || ev.kind === 'notice' || ev.kind === 'invitation') && !isDoneOrClosed && isToday && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => attendSpecialCalendarEvent(ev.id)}
          >
            參與活動
          </button>
        )}

        {ev.kind === 'invitation' && !isDoneOrClosed && (
          <>
            <button
              type="button"
              className="btn btn-ivory btn-sm"
              onClick={() => rescheduleCalendarEvent(ev.id, ev.day + 1, ev.id === 'd07.mun_invite' ? 1170 : ev.startMinute)}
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

        {ev.id.startsWith('booking.') && !isDoneOrClosed && (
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
    );
  };

  const renderTimelineRow = (ev: ResolvedCalendarEvent) => {
    const status = getEventStatusInfo(gameState, ev, curDay);
    const isSelected = selectedEvent?.id === ev.id;
    const isDeadline = ev.kind === 'deadline' || ev.onMiss === 'competition_missed' || ev.onMiss === 'mun_conference_missed';
    const dotColor = KIND_ACCENT[ev.kind] ?? '#4e769b';

    return (
      <button
        key={ev.id}
        type="button"
        data-testid={`diary-event-${ev.id}`}
        className={`s3-diary-entry-row ${isSelected ? 'is-selected' : ''} ${
          isDeadline && status.key !== 'done' ? 'is-deadline' : ''
        } ${status.key === 'done' ? 'is-done' : ''}`}
        onClick={() => setSelectedEventId(ev.id)}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
          <span
            className="num-tabular"
            style={{ width: 42, fontSize: 12, fontWeight: 700, color: '#4c465e', flexShrink: 0 }}
          >
            {localTime(ev.startMinute,ev.day)}
          </span>
          <span className="s3-diary-dot" style={{ background: dotColor, flexShrink: 0 }} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {localizeEventTitle(ev)}
            </div>
            <div style={{ fontSize: 11, color: '#5d5575' }}>
              {localizeCalendarKind(ev.kind)}
              {ev.effectiveLocation ? ` · ${localizeMapName(ev.effectiveLocation)}` : ''}
            </div>
          </div>
        </div>

        {(status.key === 'done' || status.key === 'missed' || status.key === 'declined' || status.key === 'deadline' || status.key === 'active') && (
          <span className={`s3-diary-stamp is-${status.key}`}>
            {status.key === 'done' && <CheckCircle2 size={10} />}
            {status.label}
          </span>
        )}
      </button>
    );
  };

  const renderDetailSidebar = () => (
    <div className="s3-diary-page-right">
      <div className="s3-diary-section-head">
        <span>當日紀錄與記事</span>
        <span className="num-tabular" style={{ fontSize: 11, color: '#5d5575' }}>
          {selectedDay === curDay ? '今天' : selectedDay < curDay ? '過去紀錄' : '未來預定'}
        </span>
      </div>

      {selectedEvent ? (
        <div className="s3-diary-detail-card" data-testid="diary-selected-detail">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
            <div>
              <span style={{ fontSize: 11, fontWeight: 700, color: KIND_ACCENT[selectedEvent.kind] ?? '#4e769b' }}>
                {localizeCalendarKind(selectedEvent.kind)}
              </span>
              <h4 style={{ margin: '2px 0 0', fontSize: 15, fontFamily: 'var(--font-display)' }}>
                {localizeEventTitle(selectedEvent)}
              </h4>
            </div>
            <span className={`s3-diary-stamp is-${getEventStatusInfo(gameState, selectedEvent, curDay).key}`}>
              {getEventStatusInfo(gameState, selectedEvent, curDay).label}
            </span>
          </div>

          <div className="num-tabular" style={{ fontSize: 12, color: '#4c465e', display: 'flex', flexDirection: 'column', gap: 3 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Clock size={12} /> Day {selectedEvent.day} · {localTime(selectedEvent.startMinute,selectedEvent.day)}
              {selectedEvent.durationMinutes > 0 ? `（${selectedEvent.durationMinutes} 分鐘）` : '（時間節點）'}
            </span>
            {selectedEvent.effectiveLocation && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <MapPin size={12} /> {localizeMapName(selectedEvent.effectiveLocation)}
              </span>
            )}
          </div>

          {renderEventActions(selectedEvent)}
        </div>
      ) : (
        <div className="s3-diary-detail-card">
          <strong style={{ fontSize: 13 }}>自由空白日</strong>
          <div style={{ fontSize: 12, color: '#5d5575', lineHeight: 1.55 }}>
            這一天沒有固定課表或社團日程，可自在安排出遊或休息。
          </div>
        </div>
      )}

      {/* Linked Annotation Assignment Note */}
      <button
        type="button"
        className="s3-diary-detail-card"
        style={{ textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit' }}
        onClick={() => openModal('annotation')}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
          <strong style={{ fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <BookOpenCheck size={14} color="#b86784" /> 本週文學標註 (Annotation)
          </strong>
          <span className="num-tabular" style={{ fontSize: 11, fontWeight: 700, color: '#4e769b' }}>
            {gameState.annotation.submitted ? '已繳交' : `${annPct}%`}
          </span>
        </div>
        <SakuraMeter value={annPct} max={100} label="文學標註作業進度" compact tone="sky" />
        <div style={{ fontSize: 11, color: '#5d5575' }}>
          {gameState.annotation.dueDay
            ? `截止：Day ${gameState.annotation.dueDay} ${localTime(gameState.annotation.dueMinute ?? 480,gameState.annotation.dueDay ?? curDay)}`
            : '平日可於書桌或筆電累積閱讀筆記'}
        </div>
      </button>

      {/* Natural Deadlines & Important Reminders (Non-spoiler) */}
      {reminders.length > 0 && (
        <div className="s3-diary-note-box">
          <strong style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5, color: '#8c2625' }}>
            <Bell size={12} /> 重要截止與行事提醒
          </strong>
          {reminders.slice(0, 4).map((r) => (
            <div key={r.event.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
              <span>• {localizeEventTitle(r.event)}</span>
              <span className="num-tabular" style={{ color: '#5d5575' }}>Day {r.event.day}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // Group day events into diary segments
  const groupedSegments = (['早晨', '午前', '午後', '放學與傍晚'] as const)
    .map((seg) => ({
      seg,
      items: dayEvents.filter((ev) => getSegmentTitle(ev.startMinute) === seg)
    }))
    .filter((g) => g.items.length > 0);

  return (
    <div
      className={`s3-diary-root ${compact ? 'is-compact' : ''}`}
      data-testid="calendar-view"
      data-material="diary-paper"
    >
      {/* Diary Header & Tabs */}
      <div className="s3-diary-topbar">
        <SakuraTabs
          ariaLabel="行事曆檢視模式"
          activeId={viewMode}
          onSelect={setViewMode}
          items={[
            { id: 'day', label: '今日手帳' },
            { id: 'week', label: '週行程' },
            { id: 'month', label: '月曆' },
            { id: 'agenda', label: '重要清單' }
          ]}
        />

        <div className="s3-diary-date-nav num-tabular">
          <button
            type="button"
            className="btn btn-sm"
            aria-label="前一天"
            data-testid="calendar-prev-day-btn"
            onClick={() => setSelectedDay((d) => Math.max(1, d - 1))}
          >
            <ChevronLeft size={14} />
          </button>
          <div className="s3-diary-date-pill">
            <CalIcon size={13} color="#b86784" />
            <strong>Day {selectedDay}</strong>
            <span>
              {dayParts.month}/{dayParts.dayOfMonth} {dayParts.weekdayZh}
            </span>
            <span className="s3-diary-phase-seal">{dayParts.phaseLabelZh}</span>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            aria-label="後一天"
            data-testid="calendar-next-day-btn"
            onClick={() => setSelectedDay((d) => d + 1)}
          >
            <ChevronRight size={14} />
          </button>
          {selectedDay !== curDay && (
            <button type="button" className="btn btn-sky btn-sm" onClick={() => setSelectedDay(curDay)}>
              回今日
            </button>
          )}
        </div>
      </div>

      {/* DAY VIEW: Bound Two-Page Techo Spread */}
      {viewMode === 'day' && (
        <div className="s3-diary-spread">
          <div className="s3-diary-page-left s3-scroll-paper">
            <div className="s3-diary-section-head">
              <span>
                {dayParts.month}月{dayParts.dayOfMonth}日 {dayParts.weekdayZh} · 時間軸
              </span>
              <span className="num-tabular" style={{ fontSize: 11, color: '#5d5575' }}>
                {selectedDay === curDay
                  ? `現在 ${localTime(getMinuteOfDay(gameState.virtualMinute),curDay)}`
                  : `${dayEvents.length} 項紀錄`}
              </span>
            </div>

            {dayEvents.length === 0 ? (
              <div style={{ padding: '24px 8px', textAlign: 'center', fontSize: 13, color: '#5d5575' }}>
                這一天沒有固定課表與排程，適合散步、看書或約朋友出門。
              </div>
            ) : (
              groupedSegments.map(({ seg, items }) => (
                <div key={seg} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div className="s3-diary-segment-title">✦ {seg}</div>
                  {items.map(renderTimelineRow)}
                </div>
              ))
            )}
          </div>

          {renderDetailSidebar()}
        </div>
      )}

      {/* WEEK VIEW: Mon–Sun 7-Day Planner */}
      {viewMode === 'week' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="s3-diary-week-grid">
            {Array.from({ length: 7 }, (_, i) => weekStartDay + i).map((d) => {
              const p = getVirtualDateParts(toAbsoluteMinute(d, 420));
              const evs = getEventsForDay(gameState, d).filter(
                (e) => e.kind !== 'free_window' && !isSpoilerCalendarEvent(gameState, e)
              );
              const isToday = d === curDay;
              const isSel = d === selectedDay;
              return (
                <div
                  key={d}
                  className={`s3-diary-week-col ${isToday ? 'is-today' : ''} ${isSel ? 'is-selected' : ''}`}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(41,38,56,0.1)', paddingBottom: 4 }}>
                    <strong className="num-tabular" style={{ fontSize: 12 }}>
                      D{d} {p.weekdayZh}
                    </strong>
                    <button
                      type="button"
                      className="btn btn-ivory btn-sm"
                      style={{ padding: '1px 6px', fontSize: 10.5 }}
                      onClick={() => {
                        setSelectedDay(d);
                        setViewMode('day');
                      }}
                    >
                      寫入
                    </button>
                  </div>
                  {evs.length === 0 ? (
                    <span style={{ fontSize: 11, color: '#5d5575', marginTop: 6 }}>自由安排</span>
                  ) : (
                    evs.slice(0, 6).map((e) => (
                      <div key={e.id} className="s3-diary-week-item">
                        <span className="s3-diary-dot" style={{ background: KIND_ACCENT[e.kind] ?? '#4e769b', flexShrink: 0 }} />
                        <span className="num-tabular" style={{ color: '#5d5575' }}>{localTime(e.startMinute,e.day)}</span>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {localizeEventTitle(e)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MONTH VIEW: True Mon–Sun Month Grid + Selected Day Summary */}
      {viewMode === 'month' && (
        <div className="s3-diary-month-layout">
          <div className="s3-diary-page-left" style={{ borderRadius: 14, border: '1px solid rgba(41,38,56,0.14)' }}>
            <div className="s3-diary-month-weekdays">
              {['週一', '週二', '週三', '週四', '週五', '週六', '週日'].map((wd) => (
                <div key={wd}>{wd}</div>
              ))}
            </div>
            <div className="s3-diary-month-grid">
              {Array.from(
                { length: 28 },
                (_, i) => Math.max(1, weekStartDay - ((Math.floor((weekStartDay - 1) / 7) % 4) * 7)) + i
              ).map((d) => {
                const p = getVirtualDateParts(toAbsoluteMinute(d, 420));
                const evs = getEventsForDay(gameState, d).filter(
                  (e) => e.kind !== 'class' && e.kind !== 'free_window' && !isSpoilerCalendarEvent(gameState, e)
                );
                return (
                  <button
                    key={d}
                    type="button"
                    className={`s3-diary-month-cell ${d === curDay ? 'is-today' : ''} ${
                      d === selectedDay ? 'is-selected' : ''
                    } ${p.isSchoolVacation ? 'is-vacation' : ''}`}
                    onClick={() => setSelectedDay(d)}
                  >
                    <div className="num-tabular" style={{ fontSize: 11, fontWeight: 800 }}>
                      {p.month}/{p.dayOfMonth}
                    </div>
                    <div className="s3-diary-dot-row">
                      {evs.slice(0, 4).map((e) => (
                        <span
                          key={e.id}
                          className="s3-diary-dot"
                          style={{ background: KIND_ACCENT[e.kind] ?? '#4e769b' }}
                          title={localizeEventTitle(e)}
                        />
                      ))}
                    </div>
                    <div style={{ fontSize: 10, color: '#5d5575' }}>
                      D{d}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="s3-diary-page-right" style={{ borderRadius: 14, border: '1px solid rgba(41,38,56,0.14)' }}>
            <div className="s3-diary-section-head">
              <span>Day {selectedDay} 精簡日程</span>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setViewMode('day')}
              >
                展開日誌
              </button>
            </div>
            {dayEvents.length === 0 ? (
              <div style={{ fontSize: 12, color: '#5d5575' }}>無固定日程</div>
            ) : (
              dayEvents.slice(0, 6).map((e) => (
                <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, padding: '4px 0', borderBottom: '1px dashed rgba(41,38,56,0.1)' }}>
                  <span>
                    <strong className="num-tabular">{localTime(e.startMinute,e.day)}</strong> {localizeEventTitle(e)}
                  </span>
                  <span style={{ fontSize: 11, color: '#5d5575' }}>
                    {getEventStatusInfo(gameState, e, curDay).label}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* AGENDA VIEW: Upcoming Important Milestones */}
      {viewMode === 'agenda' && (
        <div className="s3-diary-page-left" style={{ borderRadius: 14, border: '1px solid rgba(41,38,56,0.14)' }}>
          <div className="s3-diary-section-head">
            <span>未來 14 天重要事件與截止日</span>
            <Sparkles size={14} color="#b86784" />
          </div>
          {Array.from({ length: 14 }, (_, i) => curDay + i)
            .flatMap((d) => getEventsForDay(gameState, d))
            .filter(
              (e) => e.kind !== 'class' && e.kind !== 'free_window' && !isSpoilerCalendarEvent(gameState, e)
            )
            .slice(0, 18)
            .map((e) => (
              <div key={`${e.day}_${e.id}`} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <span className="num-tabular" style={{ fontSize: 11, fontWeight: 800, color: '#6b5692' }}>
                  Day {e.day} · {getVirtualDateParts(toAbsoluteMinute(e.day, 420)).month}/{getVirtualDateParts(toAbsoluteMinute(e.day, 420)).dayOfMonth}
                </span>
                {renderTimelineRow(e)}
              </div>
            ))}
        </div>
      )}

      {/* Tucked-away Transitional Wait Utility (Collapsed by Default) */}
      <div className="s3-diary-footer-bar">
        <span style={{ fontSize: 11.5, color: '#5d5575' }}>
          瀏覽過去或未來日期不會消耗或推進遊戲時間
        </span>

        <div>
          <button
            type="button"
            className="btn btn-sm"
            data-testid="diary-wait-toggle"
            onClick={() => setShowWaitDrawer((v) => !v)}
          >
            <Clock size={12} /> 時間快轉（過渡工具）
            <ChevronDown size={12} style={{ transform: showWaitDrawer ? 'rotate(180deg)' : undefined }} />
          </button>
          {showWaitDrawer && (
            <div style={{ display: 'inline-flex', gap: 5, marginLeft: 8, flexWrap: 'wrap' }}>
              {[5, 15, 30, 60].map((m) => (
                <button key={m} type="button" className="btn btn-sm" onClick={() => waitTime(m)}>
                  +{m}m
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
