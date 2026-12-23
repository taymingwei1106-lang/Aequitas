import { Link } from "react-router-dom";

import Icon from "../icons/Icon";

/*
 * A to-do list as on Home: the first item stands out as "Next up", a few
 * more follow as rows, and the rest fold away.
 *
 *   items: [{ icon, title, message, link }]
 */
function NextUp({ item }) {
  const body = (
    <>
      <span className="icon" aria-hidden="true">
        <Icon name={item.icon || item.emoji} size={20} />
      </span>
      <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: "var(--color-primary)" }}>Next up</span>
        <strong style={{ fontSize: 15, lineHeight: 1.35 }}>{item.title}</strong>
        {item.message && (
          <span style={{ fontSize: 13, color: "var(--color-text-secondary)", lineHeight: 1.45 }}>{item.message}</span>
        )}
      </span>
      <span aria-hidden="true" style={{ color: "var(--color-primary)", fontSize: 20 }}>
        {item.link ? "›" : ""}
      </span>
    </>
  );
  return item.link ? (
    <Link to={item.link} className="next-up">
      {body}
    </Link>
  ) : (
    <div className="next-up">{body}</div>
  );
}

function TodoRow({ item, showMessage }) {
  const body = (
    <>
      <span style={{ display: "flex", gap: 10, alignItems: showMessage ? "flex-start" : "center", minWidth: 0 }}>
        <span
          aria-hidden="true"
          style={{ display: "grid", placeItems: "center", width: 24, color: "var(--color-text-secondary)", paddingTop: showMessage ? 1 : 0 }}
        >
          <Icon name={item.icon || item.emoji} size={19} />
        </span>
        <span style={{ minWidth: 0 }}>
          <span className="row-title" style={{ fontSize: 14, display: "block" }}>
            {item.title}
          </span>
          {showMessage && item.message && <span className="row-sub" style={{ display: "block" }}>{item.message}</span>}
        </span>
      </span>
      <span aria-hidden="true" style={{ color: "var(--color-text-muted)" }}>
        {item.link ? "›" : ""}
      </span>
    </>
  );
  return <li>{item.link ? <Link to={item.link}>{body}</Link> : <div className="row-static">{body}</div>}</li>;
}

export default function TodoBlock({ items, visible = 3, showMessages = false, emptyText = "✓ Nothing needs attention." }) {
  const [first, ...rest] = items;
  if (!first) {
    return <p style={{ margin: 0, color: "var(--color-success)", fontWeight: 600 }}>{emptyText}</p>;
  }
  const shown = rest.slice(0, visible);
  const more = rest.slice(visible);
  return (
    <>
      <NextUp item={first} />
      {shown.length > 0 && (
        <ul className="home-rows" style={{ marginTop: 6 }}>
          {shown.map((item, index) => (
            <TodoRow key={`${item.title}-${index}`} item={item} showMessage={showMessages} />
          ))}
        </ul>
      )}
      {more.length > 0 && (
        <details>
          <summary style={{ cursor: "pointer", fontSize: 13, fontWeight: 600, color: "var(--color-link)", padding: "8px 2px" }}>
            Show {more.length} more
          </summary>
          <ul className="home-rows">
            {more.map((item, index) => (
              <TodoRow key={`${item.title}-${index}`} item={item} showMessage={showMessages} />
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
