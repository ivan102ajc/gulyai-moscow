import { createRoot } from "react-dom/client";
import { loadCity } from "./data";
import "./index.css";
import "./App.css";
import "./cat.css";
const root = createRoot(document.getElementById("root")!);
async function boot() {
  root.render(
    <main className="loading">
      <img src="/walk.svg" width="84" alt="" />
      <h2>Шуша изучает карту…</h2>Москва · загружаем места
    </main>,
  );
  try {
    const res = await fetch("/moscow.json", {
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw Error();
    loadCity(await res.json());
    const { default: App } = await import("./App");
    root.render(<App />);
  } catch {
    root.render(
      <main className="loading">
        Не удалось загрузить каталог Москвы.
        <button onClick={() => location.reload()}>Повторить</button>
      </main>,
    );
  }
}
void boot();
