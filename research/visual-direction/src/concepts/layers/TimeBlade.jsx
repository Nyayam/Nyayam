// The temporal scrubber: not a page slider but the time axis of the strata itself. Its track is the projection of the
// section's time axis, its thumb sits exactly where the date plane cuts the strata, and dragging maps the pointer
// back to a date through the same projection. Event ticks are the legal events of the topic, each a button.
// Accessible as a slider: arrows move a month, Page Up/Down a year, Home/End the ends; value text is the full date.
import { useCallback, useEffect, useRef, useState } from 'react';
import { DAY, INSTRUMENTS, T_MAX, T_MIN, fmt, fmtShort } from './strata.js';


export default function TimeBlade({ projector, t, onChange, onJump, events, label, compact = false }) {
  const [pos, setPos] = useState(null); // { top, bottom, x, thumbY, ticks: [{ y }] }
  const drag = useRef(false);
  const host = useRef(null);
  const layout = useCallback(() => {
    if (!projector) return;
    const a = projector.axisAt(T_MAX);
    const b = projector.axisAt(T_MIN);
    const th = projector.axisAt(t);
    if (!a || !b || !th) return;
    const ticks = events.map((e) => projector.axisAt(e.t)?.y ?? null);
    const years = [];
    for (let yr = 2020; yr <= 2027; yr++) years.push({ yr, y: projector.axisAt(Date.UTC(yr, 0, 1))?.y });
    setPos({ top: a.y, bottom: b.y, x: Math.min(a.x, b.x), thumbY: th.y, ticks, years });
  }, [projector, t, events]);
  useEffect(() => {
    layout();
    return projector?.onRender?.(layout);
  }, [projector, layout]);

  // The stage's position is read once per drag: reading it on every move forced a layout per frame (profiled).
  const origin = useRef(0);
  const fromPointer = (e) => onChange(Math.round(projector.dateAtScreenY(e.clientY - origin.current) / DAY) * DAY, { drag: true });
  const onKeyDown = (e) => {
    // Calendar steps: a month is a month and a year a year (1 January 2027 → 1 January 2026), not a count of days.
    const months = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 12, PageDown: -12 }[e.key];
    if (months) {
      e.preventDefault();
      const d = new Date(t);
      d.setUTCMonth(d.getUTCMonth() + months);
      onChange(Math.max(T_MIN, Math.min(T_MAX, d.getTime())));
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      onChange(e.key === 'Home' ? T_MIN : T_MAX);
    }
  };
  if (!pos) return <div ref={host} />;
  const x = 0; // the blade owns a fixed gutter; its heights are the projected time axis
  // Phones: a thin gutter — the dots sit on the track, the thumb floats over the section's edge at the plane.
  const X = compact ? { track: 26, thumb: 32, ticks: 33, years: null } : { track: 154, thumb: 162, ticks: 150, years: 164 };
  return (
    <div ref={host} className="pointer-events-none absolute inset-0">
      {/* Year scale, on the measuring board */}
      {X.years != null && pos.years.map(({ yr, y }) => y != null && (
        <span key={yr} aria-hidden="true" className="absolute text-[0.75rem] font-semibold text-[#7d8697] tabular" style={{ left: x + X.years, top: y - 8 }}>
          {yr}
        </span>
      ))}
      {/* Legal events: ticks on the axis, each one a jump */}
      {events.map((ev, i) => {
        const y = pos.ticks[i];
        if (y == null) return null;
        // Events close in time share a height: label the first, keep the rest as dots (each still a button).
        const crowded = events.some((o, j) => j !== i && pos.ticks[j] != null && Math.abs(pos.ticks[j] - y) < 22);
        const rank = events.slice(0, i).filter((o, j) => pos.ticks[j] != null && Math.abs(pos.ticks[j] - y) < 22).length;
        const inst = ev.inst ? INSTRUMENTS[ev.inst] : null;
        const on = Math.abs(ev.t - t) < DAY;
        return (
          <button
            key={ev.at + ev.label}
            type="button"
            onClick={() => onJump(ev.t)}
            className={`group pointer-events-auto absolute flex min-h-6 min-w-6 items-center justify-end gap-1.5 rounded-full py-0.5 pe-2 ps-1 text-[0.75rem] leading-tight whitespace-nowrap transition-colors duration-150 ${on ? 'bg-[#f3f5f8] text-[#0d1016]' : 'text-[#c5ccd8] hover:bg-[#232936]'}`}
            style={{ right: `calc(100% - ${x + X.ticks - (compact ? 0 : 16 * rank)}px)`, top: y - 12 }}
            aria-label={`Go to ${fmt(ev.t)}: ${ev.label}`}
          >
            <span className={`max-w-[7.25rem] truncate ${crowded || compact ? 'sr-only' : ''}`}>{ev.label}</span>
            {crowded && <span aria-hidden="true" className="pointer-events-none absolute end-full me-1 hidden rounded-md bg-[#f3f5f8] px-2 py-0.5 whitespace-nowrap text-[#0d1016] group-hover:block group-focus-visible:block">{ev.label}</span>}
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: inst ? inst.color : '#f3f5f8', boxShadow: '0 0 0 2px #0d1016' }} />
          </button>
        );
      })}
      {/* The track (the projected time axis) and the thumb (where the plane is) */}
      <div aria-hidden="true" className="absolute w-px bg-[#3a4252]" style={{ left: x + X.track, top: pos.top, height: pos.bottom - pos.top }} />
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={T_MIN}
        aria-valuemax={T_MAX}
        aria-valuenow={Math.round(t)}
        aria-valuetext={fmt(t)}
        aria-orientation="vertical"
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          origin.current = host.current.parentElement.getBoundingClientRect().top;
          drag.current = true;
        }}
        onPointerMove={(e) => drag.current && fromPointer(e)}
        onPointerUp={() => (drag.current = false)}
        onPointerCancel={() => (drag.current = false)}
        className="pointer-events-auto absolute flex min-h-11 cursor-ns-resize touch-none items-center gap-2 rounded-full bg-[#f3f5f8] py-1 ps-3 pe-3.5 text-[#0d1016] shadow-[0_0_0_4px_#0d1016] select-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#8fb2ff]"
        style={{ left: x + X.thumb, top: pos.thumbY - 22 }}
      >
        <span aria-hidden="true" className="flex flex-col gap-[3px]">
          <span className="block h-px w-3 bg-current" />
          <span className="block h-px w-3 bg-current" />
        </span>
        <span className="display text-[1.0625rem] leading-none whitespace-nowrap tabular">{fmtShort(t)}</span>
      </div>
    </div>
  );
}
