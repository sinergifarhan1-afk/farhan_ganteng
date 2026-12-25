"use client";
import "@xyflow/react/dist/style.css";
import "./journey.css";
import { addEdge, Controls, Handle, Position, ReactFlow, ReactFlowProvider, useEdgesState, useNodesState, useReactFlow, type Connection, type Edge, type Node, type NodeProps } from "@xyflow/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { publishJourneyAction, saveJourneyAction } from "@/app/admin/journey-actions";
import { insertAfter, removeNode, summary, type DraftNode } from "@/lib/journey/edit";
import { NODE_LABEL, OUTS, STOPS, validate, type Draft, type NodeType, type Stop } from "@/lib/journey/graph";
import type { JourneyRow, NodeStat, Results } from "@/lib/journey/store";
import { StepForm } from "./journey-step-form";
import { Notice, useAction } from "./ui";

type StepData = { type: NodeType; config: DraftNode["config"] };
type StepNode = Node<StepData, "step">;
type AddType = Exclude<NodeType, "entry">;
const num = new Intl.NumberFormat("id-ID");
const ADD: [string, AddType[]][] = [["Kirim", ["popup", "cs_task", "webhook"]], ["Waktu", ["wait", "wait_until"]], ["Arahkan", ["check", "split", "end"]]];
const SENDS: NodeType[] = ["popup", "cs_task", "webhook"];

const toNodes = (d: Draft, old: StepNode[] = [], selected?: string): StepNode[] => d.nodes.map((n) => {
  const was = old.find((o) => o.id === n.id);
  return { ...was, id: n.id, type: "step", position: { x: n.x, y: n.y }, data: { type: n.type, config: n.config }, deletable: n.type !== "entry", selected: n.id === selected };
});
const toEdges = (d: Draft): Edge[] => d.edges.map((e) => ({ id: `${e.from}:${e.out}`, source: e.from, sourceHandle: e.out, target: e.to }));
const toDraft = (nodes: StepNode[], edges: Edge[]): Draft => ({
  nodes: nodes.map((n) => ({ id: n.id, type: n.data.type, x: Math.round(n.position.x), y: Math.round(n.position.y), config: n.data.config })),
  edges: edges.map((e) => ({ from: e.source, out: e.sourceHandle ?? "next", to: e.target })),
});

const Info = createContext<{ bad: Set<string>; stats: Map<string, NodeStat> }>({ bad: new Set(), stats: new Map() });

function Step({ id, data }: NodeProps<StepNode>) {
  const { bad, stats } = useContext(Info);
  const outs = OUTS[data.type], s = stats.get(id), send = SENDS.includes(data.type);
  return (
    <div className={`jr-node${send ? " is-send" : ""}${data.type === "entry" || data.type === "end" ? " is-edge" : ""}${bad.has(id) ? " is-bad" : ""}`}>
      {data.type !== "entry" && <Handle type="target" position={Position.Top} />}
      <div className="jr-kind"><span>{NODE_LABEL[data.type]}</span>{bad.has(id) && <span className="jr-bad">Perlu dilengkapi</span>}</div>
      <div className="jr-text">{summary(data)}</div>
      {s && (s.here > 0 || s.sent > 0 || s.failed > 0) && (
        <div className="jr-stat">
          {[s.here > 0 && `${num.format(s.here)} di sini`, s.sent > 0 && `${num.format(s.sent)} terkirim`, data.type === "popup" && s.sent > 0 && `${num.format(s.seen)} dilihat, ${num.format(s.clicked)} diklik`, s.failed > 0 && `${num.format(s.failed)} gagal atau dilewati`].filter(Boolean).join(", ")}
        </div>
      )}
      {outs.map(([key, label], i) => {
        const left = `${((i + 1) * 100) / (outs.length + 1)}%`;
        return <span key={key}><Handle type="source" id={key} position={Position.Bottom} style={{ left }} />{outs.length > 1 && <span className="jr-out" style={{ left }}>{label}</span>}</span>;
      })}
    </div>
  );
}
const nodeTypes = { step: Step };

export function JourneyEditor(p: { row: JourneyRow; results: Results }) {
  return <ReactFlowProvider><Editor {...p} /></ReactFlowProvider>;
}

function Editor({ row, results }: { row: JourneyRow; results: Results }) {
  const router = useRouter();
  const flow = useReactFlow();
  const { pending, msg, setMsg, exec } = useAction();
  const [name, setName] = useState(row.name);
  const [settings, setSettings] = useState(row.settings);
  const [nodes, setNodes, onNodesChange] = useNodesState<StepNode>(toNodes(row.draft));
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(toEdges(row.draft));
  const [branch, setBranch] = useState("");
  const [confirm, setConfirm] = useState(false);

  const draft = useMemo(() => toDraft(nodes, edges), [nodes, edges]);
  const problems = useMemo(() => validate(draft).problems, [draft]);
  const current = JSON.stringify({ name, settings, draft });
  const [saved, setSaved] = useState(current);
  const dirty = current !== saved;
  const info = useMemo(() => ({ bad: new Set(problems.flatMap((x) => (x.node ? [x.node] : []))), stats: new Map(results.nodes.map((n) => [n.node_id, n])) }), [problems, results]);

  useEffect(() => {
    if (!dirty) return;
    const stop = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", stop);
    return () => removeEventListener("beforeunload", stop);
  }, [dirty]);

  const picked = nodes.filter((n) => n.selected);
  const selected = picked.length === 1 ? picked[0] : null;
  const outs = selected ? OUTS[selected.data.type] : [];
  const out = outs.some(([k]) => k === branch) ? branch : outs[0]?.[0];

  const apply = (d: Draft, select?: string) => { setNodes((old) => toNodes(d, old, select)); setEdges(toEdges(d)); setConfirm(false); };
  const select = (id: string) => { setNodes((ns) => ns.map((n) => ({ ...n, selected: n.id === id }))); void flow.fitView({ nodes: [{ id }], maxZoom: 1, duration: 0 }); };
  const add = (type: AddType) => { if (selected && out) { const id = `l${crypto.randomUUID().slice(0, 8)}`; apply(insertAfter(draft, selected.id, out, type, id), id); } };
  const connect = useCallback((c: Connection) => {
    const id = `${c.source}:${c.sourceHandle}`;
    setEdges((es) => addEdge({ ...c, id }, es.filter((e) => e.id !== id)));
  }, [setEdges]);
  const input = { name, draft, settings };
  const done = () => { setSaved(current); setConfirm(false); router.refresh(); };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 flex-1 basis-72">
          <Link href="/admin/journey" className="text-sm text-zinc-600 underline underline-offset-2" onClick={(e) => { if (dirty && !window.confirm("Perubahan belum disimpan. Tetap keluar?")) e.preventDefault(); }}>Semua journey</Link>
          <h1 className="sr-only">Alur {row.name}</h1>
          <label className="sr-only" htmlFor="jr-title">Nama journey</label>
          <input id="jr-title" className="inp mt-2 text-lg font-semibold" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
          <p className="hint">{row.live_version ? `Versi ${row.live_version} ${row.entry_open ? "sedang tayang" : "pernah tayang, pintu masuknya tertutup"}.` : "Belum pernah tayang."}{dirty ? " Ada perubahan yang belum disimpan." : row.live_version && row.changed ? " Draf ini berbeda dari versi yang tayang." : ""}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-2" disabled={pending || !dirty} onClick={() => exec(() => saveJourneyAction(row.id, input), done)}>Simpan draf</button>
          <button type="button" className="btn" disabled={pending || problems.length > 0 || (!dirty && !row.changed)} onClick={() => { setMsg(null); setConfirm(true); }}>Tayangkan</button>
        </div>
      </div>
      {confirm && (
        <div className="card flex flex-wrap items-center gap-3" role="alertdialog" aria-label="Tayangkan journey">
          <p className="min-w-0 flex-1 basis-72 text-sm">{row.live_version ? "Versi baru dipakai untuk order berikutnya. Pelanggan yang sudah di dalam menyelesaikan versi lamanya." : "Order yang masuk mulai sekarang akan mengikuti alur ini. Order lama tidak ikut."}</p>
          <button type="button" className="btn" autoFocus disabled={pending} onClick={() => exec(() => publishJourneyAction(row.id, input), done)}>Ya, tayangkan</button>
          <button type="button" className="btn-2" onClick={() => setConfirm(false)}>Batal</button>
        </div>
      )}
      <Notice msg={msg} />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="jr-canvas" role="region" aria-label="Kanvas alur journey">
            <Info.Provider value={info}>
              <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={connect}
                isValidConnection={(c) => c.source !== c.target} defaultEdgeOptions={{ type: "smoothstep" }} deleteKeyCode={["Delete", "Backspace"]}
                fitView fitViewOptions={{ maxZoom: 1 }} minZoom={0.2} maxZoom={1.5} preventScrolling={false} zoomOnScroll={false} panOnScroll={false}>
                <Controls showInteractive={false} />
              </ReactFlow>
            </Info.Provider>
          </div>
          <p className="hint mt-0">Klik langkah untuk mengubah isinya. Tarik dari titik bawah ke titik atas langkah lain untuk menyambungkan. Geser area kosong untuk memindah tampilan.</p>
          {problems.length > 0 && (
            <div className="card">
              <h2 className="h2">Perlu dilengkapi sebelum tayang</h2>
              <ul className="flex flex-col gap-1.5 text-sm">
                {problems.map((x, i) => {
                  const n = x.node ? nodes.find((m) => m.id === x.node) : null;
                  return <li key={i}>{n ? <button type="button" className="text-left underline underline-offset-2" onClick={() => select(n.id)}>{NODE_LABEL[n.data.type]}: {x.message}</button> : x.message}</li>;
                })}
              </ul>
            </div>
          )}
          <ResultsPanel results={results} />
        </div>

        <aside className="flex flex-col gap-4" aria-label="Pengaturan langkah">
          {selected ? (
            <>
              <div className="card flex flex-col gap-4">
                <h2 className="h2 mb-0">{NODE_LABEL[selected.data.type]}</h2>
                <StepForm key={selected.id} type={selected.data.type} config={selected.data.config}
                  onChange={(config) => setNodes((ns) => ns.map((n) => (n.id === selected.id ? { ...n, data: { ...n.data, config } } : n)))} />
                {selected.data.type !== "entry" && <button type="button" className="btn-danger self-start" onClick={() => apply(removeNode(draft, selected.id))}>Hapus langkah</button>}
              </div>
              {out && (
                <div className="card flex flex-col gap-3">
                  <h2 className="h2 mb-0">Tambah langkah setelah ini</h2>
                  {outs.length > 1 && <div><label className="lbl" htmlFor="jr-branch">Di cabang</label><select id="jr-branch" className="inp" value={out} onChange={(e) => setBranch(e.target.value)}>{outs.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>}
                  {ADD.map(([group, types]) => (
                    <div key={group} role="group" aria-label={group}><div className="mb-1.5 text-xs font-semibold text-zinc-600">{group}</div><div className="flex flex-wrap gap-2">{types.map((t) => <button key={t} type="button" className="btn-2 btn-sm" onClick={() => add(t)}>{NODE_LABEL[t]}</button>)}</div></div>
                  ))}
                </div>
              )}
            </>
          ) : <div className="card text-sm text-zinc-700">Pilih satu langkah di kanvas untuk mengubah isinya atau menambah langkah sesudahnya.</div>}
          <div className="card flex flex-col gap-4">
            <h2 className="h2 mb-0">Aturan journey</h2>
            <fieldset><legend className="lbl">Pelanggan langsung keluar kalau</legend>
              {(Object.keys(STOPS) as Stop[]).map((k) => (
                <label key={k} className="flex items-center gap-2 py-1 text-sm"><input type="checkbox" checked={settings.stops.includes(k)} onChange={(e) => setSettings({ ...settings, stops: e.target.checked ? [...settings.stops, k] : settings.stops.filter((s) => s !== k) })} />{STOPS[k]}</label>
              ))}
            </fieldset>
            <div><label className="lbl" htmlFor="jr-hold">Kelompok pembanding (%)</label><input id="jr-hold" className="inp" type="number" min={0} max={50} value={settings.holdout} onChange={(e) => setSettings({ ...settings, holdout: Math.min(50, Math.max(0, Math.round(Number(e.target.value) || 0))) })} /><p className="hint">Sebagian pelanggan sengaja tidak dikirimi pesan, supaya kelihatan berapa pembayaran yang benar-benar datang dari journey ini.</p></div>
          </div>
        </aside>
      </div>
    </>
  );
}

function ResultsPanel({ results }: { results: Results }) {
  if (!results.groups.length) return null;
  return (
    <section aria-labelledby="jr-res">
      <h2 id="jr-res" className="h2">Berapa yang akhirnya membayar?</h2>
      <div className="tblbox"><table className="tbl stack">
        <thead><tr><th>Kelompok</th><th className="text-right">Pelanggan</th><th className="text-right">Membayar</th><th className="text-right">Nilai order</th></tr></thead>
        <tbody>{results.groups.map((g) => (
          <tr key={g.group}><td data-l="Kelompok">{g.group === "journey" ? "Ikut journey" : "Pembanding, tanpa pesan"}</td><td data-l="Pelanggan" className="text-right tabular-nums">{num.format(g.people)}</td>
            <td data-l="Membayar" className="text-right tabular-nums">{num.format(g.paid)} ({num.format(Math.round((g.paid / g.people) * 1000) / 10)}%)</td><td data-l="Nilai order" className="text-right tabular-nums">Rp{num.format(g.revenue)}</td></tr>
        ))}</tbody></table></div>
    </section>
  );
}
