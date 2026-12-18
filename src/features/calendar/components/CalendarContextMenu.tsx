import type { ContextMenuState } from '../calendarTypes';

type CalendarContextMenuProps = {
  contextMenu: ContextMenuState;
  onEditTag: (tag: NonNullable<ContextMenuState['tag']>) => void;
  onEditEvent: (event: NonNullable<ContextMenuState['event']>) => void;
  onDeleteEvent: (event: NonNullable<ContextMenuState['event']>) => void;
  onNewEvent: (date: Date, time?: ContextMenuState['time']) => void;
};

const CalendarContextMenu = ({
  contextMenu,
  onEditTag,
  onEditEvent,
  onDeleteEvent,
  onNewEvent,
}: CalendarContextMenuProps) => {
  const { tag, event } = contextMenu;

  return (
    <div
      className="calendar-context-menu"
      role="menu"
      aria-label="Calendar actions"
      style={{ left: contextMenu.x, top: contextMenu.y }}
      onClick={(mouseEvent) => mouseEvent.stopPropagation()}
      onContextMenu={(mouseEvent) => mouseEvent.preventDefault()}
    >
      {tag && (
        <button type="button" role="menuitem" onClick={() => onEditTag(tag)}>
          Edit label and color
        </button>
      )}
      {event && !tag && (
        <>
          <button type="button" role="menuitem" onClick={() => onEditEvent(event)}>
            Edit event
          </button>
          <button type="button" role="menuitem" onClick={() => onDeleteEvent(event)}>
            Delete event
          </button>
          <span className="calendar-context-divider" />
        </>
      )}
      {!tag && (
        <button type="button" role="menuitem" onClick={() => onNewEvent(contextMenu.date, contextMenu.time)}>
          New event{contextMenu.time ? ` at ${String(contextMenu.time.hour).padStart(2, '0')}:${String(contextMenu.time.minute).padStart(2, '0')}` : ''}
        </button>
      )}
    </div>
  );
};

export default CalendarContextMenu;
