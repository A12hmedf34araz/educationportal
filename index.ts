import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

type Action = "chat" | "image" | "pdf";

interface Attachment {
  kind: "image" | "pdf";
  name: string;
  data: string;
}

interface HistoryMsg {
  role: "user" | "assistant";
  content: string;
  attachment?: Attachment;
}

interface ReqBody {
  action: Action;
  messages?: HistoryMsg[];
  prompt?: string;
  conversationId?: string;
  userId: string;
  userRole: "teacher" | "student";
  teacherId: string;
  studentId?: string | null;
  title?: string;
}

const SYSTEM_PROMPT = `You are Zynox AI, a helpful, capable, and friendly assistant embedded inside the ChemLab education portal.
You can answer questions, explain concepts, write and review code, brainstorm ideas, summarize documents, and help with chemistry and general study topics.
When a user shares an image or PDF, use the provided attachment content to answer accurately.
Be concise and clear. Use short paragraphs. Never refuse a reasonable, safe request.
IMPORTANT: Do NOT use markdown formatting symbols like **, *, #, ##, __, or backticks in your responses. Write plain text only. Use simple bullet points with a dash (-) if needed.`;

// ── Strip markdown formatting from text ──────────────────────────────────────
function stripMarkdown(text: string): string {
  return text
    .replace(/^```[\s\S]*?```/gm, "")
    .replace(/^#+\s+/gm, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/`(.+?)`/g, "$1")
    .replace(/^\s*[-*+]\s+/gm, "• ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^>\s+/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Strip markdown for CHAT responses (removes numbered list prefixes for cleaner chat)
function stripMarkdownChat(text: string): string {
  return stripMarkdown(text).replace(/^\s*\d+\.\s+/gm, "");
}

// Strip markdown for PDF rendering (PRESERVES numbered lists for proper formatting)
function stripMarkdownPdf(text: string): string {
  return text
    .replace(/^```[\s\S]*?```/gm, "")
    .replace(/^#+\s+/gm, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/`(.+?)`/g, "$1")
    .replace(/^\s*[-*+]\s+/gm, "• ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^>\s+/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// ── Markdown table parser for PDF ────────────────────────────────────────────
interface ParsedTable {
  headers: string[];
  rows: string[][];
}

function parseMarkdownTables(text: string): Array<{ type: "text" | "table"; content: string | ParsedTable }> {
  const parts: Array<{ type: "text" | "table"; content: string | ParsedTable }> = [];
  const lines = text.split("\n");
  let i = 0;
  let textBuffer: string[] = [];

  while (i < lines.length) {
    const line = lines[i].trim();
    if (line.startsWith("|") && line.endsWith("|")) {
      const nextLine = lines[i + 1]?.trim() ?? "";
      if (nextLine.startsWith("|") && /^\|[\s\-:|]+\|$/.test(nextLine)) {
        if (textBuffer.length > 0) {
          parts.push({ type: "text", content: textBuffer.join("\n") });
          textBuffer = [];
        }
        const headers = line.split("|").slice(1, -1).map((c) => c.trim());
        i += 2;
        const rows: string[][] = [];
        while (i < lines.length) {
          const rowLine = lines[i].trim();
          if (!rowLine.startsWith("|")) break;
          rows.push(rowLine.split("|").slice(1, -1).map((c) => c.trim()));
          i++;
        }
        parts.push({ type: "table", content: { headers, rows } });
        continue;
      }
    }
    textBuffer.push(lines[i]);
    i++;
  }
  if (textBuffer.length > 0) {
    parts.push({ type: "text", content: textBuffer.join("\n") });
  }
  return parts;
}

// ── PDF generator: handles tables + text with proper formatting ───────────────
async function generatePdfDataUrl(title: string, rawText: string): Promise<string> {
  try {
    const { jsPDF } = await import("npm:jspdf@2.5.2");
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 50;
    const contentW = pageW - margin * 2;
    let y = margin;

    function checkPage(needed: number) {
      if (y + needed > pageH - margin) {
        doc.addPage();
        y = margin;
      }
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(20, 40, 80);
    for (const line of doc.splitTextToSize(title, contentW)) {
      checkPage(24);
      doc.text(line, margin, y);
      y += 24;
    }
    y += 4;
    doc.setDrawColor(20, 40, 80);
    doc.setLineWidth(1.2);
    doc.line(margin, y, pageW - margin, y);
    y += 14;

    const parts = parseMarkdownTables(rawText);

    for (const part of parts) {
      if (part.type === "table") {
        const { headers, rows } = part.content as ParsedTable;
        const colCount = headers.length;
        const colW = contentW / colCount;
        const cellPad = 6;
        const headerH = 22;
        const rowH = 18;

        checkPage(headerH + rowH * Math.min(rows.length, 3));

        doc.setFillColor(20, 40, 80);
        doc.rect(margin, y, contentW, headerH, "F");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(255, 255, 255);
        for (let c = 0; c < colCount; c++) {
          const cx = margin + c * colW;
          const text = headers[c] ?? "";
          const clipped = doc.splitTextToSize(text, colW - cellPad * 2)[0] ?? text;
          doc.text(clipped, cx + cellPad, y + 14);
        }
        y += headerH;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        for (let r = 0; r < rows.length; r++) {
          checkPage(rowH);
          if (r % 2 === 0) {
            doc.setFillColor(240, 244, 255);
            doc.rect(margin, y, contentW, rowH, "F");
          }
          doc.setTextColor(30, 30, 30);
          for (let c = 0; c < colCount; c++) {
            const cx = margin + c * colW;
            const text = rows[r][c] ?? "";
            const clipped = doc.splitTextToSize(text, colW - cellPad * 2)[0] ?? text;
            doc.text(clipped, cx + cellPad, y + 12);
          }
          doc.setDrawColor(200, 210, 230);
          doc.setLineWidth(0.3);
          doc.line(margin, y + rowH, margin + contentW, y + rowH);
          y += rowH;
        }
        doc.setDrawColor(20, 40, 80);
        doc.setLineWidth(0.8);
        doc.rect(margin, y - rows.length * rowH - headerH, contentW, rows.length * rowH + headerH);
        doc.setLineWidth(0.3);
        doc.setDrawColor(160, 180, 220);
        for (let c = 1; c < colCount; c++) {
          const cx = margin + c * colW;
          doc.line(cx, y - rows.length * rowH - headerH, cx, y);
        }
        y += 16;
      } else {
        const cleaned = stripMarkdownPdf(part.content as string).trim();
        if (!cleaned) continue;

        const paragraphs = cleaned.split(/\n\s*\n/);
        doc.setTextColor(30, 30, 30);

        for (const para of paragraphs) {
          if (!para.trim()) continue;
          const lines = para.split("\n");
          const firstLine = lines[0].trim();

          // Detect ## headings (kept by stripMarkdownPdf)
          const isHashHeading = /^#{1,3}\s+/.test(firstLine);
          // Detect a standalone heading line (short, no terminal punctuation, single line)
          const isStandaloneHeading = !isHashHeading
            && lines.length === 1
            && firstLine.length < 80
            && !/[.,:;]$/.test(firstLine)
            && !/^\d+\.\s/.test(firstLine)
            && !/^•\s/.test(firstLine);

          if (isHashHeading) {
            const headingText = firstLine.replace(/^#{1,3}\s+/, "");
            checkPage(22);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(13);
            doc.setTextColor(20, 40, 80);
            for (const line of doc.splitTextToSize(headingText, contentW)) {
              checkPage(18);
              doc.text(line, margin, y);
              y += 18;
            }
            y += 4;
            doc.setTextColor(30, 30, 30);
          } else if (isStandaloneHeading) {
            checkPage(22);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(12);
            doc.setTextColor(20, 40, 80);
            doc.text(firstLine, margin, y);
            y += 18;
            doc.setTextColor(30, 30, 30);
          } else {
            // Render each line, preserving numbered list and bullet formatting
            doc.setFont("helvetica", "normal");
            doc.setFontSize(10.5);
            for (const rawLine of lines) {
              const line = rawLine.trim();
              if (!line) continue;
              const isNumbered = /^\d+\.\s+/.test(line);
              const isBullet = /^•\s+/.test(line);
              const indent = isNumbered || isBullet ? 18 : 0;
              const wrapped = doc.splitTextToSize(line, contentW - indent);
              for (const wl of wrapped) {
                checkPage(15);
                doc.text(wl, margin + indent, y);
                y += 15;
              }
            }
            y += 6;
          }
        }
      }
    }

    const totalPages = (doc.internal as any).getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text(`Page ${p} of ${totalPages}`, pageW / 2, pageH - 20, { align: "center" });
    }

    return doc.output("datauristring") as string;
  } catch {
    return generateManualPdf(title, stripMarkdown(rawText));
  }
}

// ── Fallback plain-text PDF (no external deps) ──────────────────────────────
function generateManualPdf(title: string, text: string): string {
  function escape(s: string): string {
    return s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)").replace(/\r/g, "");
  }
  function toLatin1(s: string): string {
    return s.replace(/[^\x20-\x7E\xA0-\xFF]/g, "?");
  }
  function wrap(t: string, maxChars: number): string[] {
    const result: string[] = [];
    for (const rawLine of t.split("\n")) {
      if (rawLine.length <= maxChars) { result.push(rawLine); continue; }
      const words = rawLine.split(" ");
      let cur = "";
      for (const w of words) {
        if (((cur ? cur + " " : "") + w).length > maxChars) { if (cur) result.push(cur); cur = w; }
        else cur = cur ? cur + " " + w : w;
      }
      if (cur) result.push(cur);
    }
    return result;
  }
  const pageW = 612, pageH = 792, mg = 72, mc = 80;
  const pages: { content: string }[] = [];
  let lines: string[] = [], y = pageH - mg;
  function newPage() { pages.push({ content: lines.join("\n") }); lines = []; y = pageH - mg; }
  function addLine(t: string, sz: number, lh: number) {
    if (y - lh < mg) newPage();
    lines.push(`BT /F1 ${sz} Tf ${mg} ${y - sz} Td (${escape(toLatin1(t))}) Tj ET`);
    y -= lh;
  }
  for (const l of wrap(title, 70)) addLine(l, 16, 22);
  y -= 10;
  for (const para of text.split(/\n\s*\n/)) {
    for (const l of wrap(para, mc)) addLine(l, 12, 16);
    y -= 8;
  }
  if (lines.length > 0) newPage();
  const np = pages.length;
  const fon = 3 + np * 2;
  let pdf = "%PDF-1.4\n";
  const off: number[] = [];
  function obj(c: string) { off.push(pdf.length); pdf += `${off.length + 1} 0 obj\n${c}\nendobj\n`; }
  obj("<< /Type /Catalog /Pages 2 0 R >>");
  obj(`<< /Type /Pages /Kids [${Array.from({ length: np }, (_, i) => `${3 + i * 2} 0 R`).join(" ")}] /Count ${np} >>`);
  for (let i = 0; i < np; i++) {
    obj(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Contents ${4 + i * 2} 0 R /Resources << /Font << /F1 ${fon} 0 R >> >> >>`);
    obj(`<< /Length ${pages[i].content.length} >>\nstream\n${pages[i].content}\nendstream`);
  }
  obj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  const xo = pdf.length;
  pdf += `xref\n0 ${off.length + 1}\n0000000000 65535 f \n`;
  for (const o of off) pdf += `${o.toString().padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${off.length + 1} /Root 1 0 R >>\nstartxref\n${xo}\n%%EOF`;
  let bin = "";
  for (let i = 0; i < pdf.length; i++) bin += String.fromCharCode(pdf.charCodeAt(i) & 0xff);
  return `data:application/pdf;base64,${btoa(bin)}`;
}

// ── Free text generation via Pollinations.ai (completely free, no API key) ────
async function pollinationsGet(prompt: string, model = "openai"): Promise<string> {
  const promptEncoded = encodeURIComponent(prompt.slice(0, 3500));
  const seed = Math.floor(Math.random() * 99999);
  const url = `https://text.pollinations.ai/${promptEncoded}?model=${model}&seed=${seed}&private=true&referrer=chemlab-portal`;

  let lastErr: Error | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(45000),
        headers: { "Accept": "text/plain" },
      });
      if (res.status === 429) {
        // Rate limited — wait and retry
        await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
        lastErr = new Error("Rate limited, retrying...");
        continue;
      }
      if (!res.ok) throw new Error(`Free AI request failed (${res.status})`);
      const text = await res.text();
      if (!text || text.trim().length === 0) throw new Error("Empty response from AI.");
      return text.trim();
    } catch (e) {
      lastErr = e instanceof Error ? e : new Error(String(e));
      if (attempt < 2) await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
    }
  }
  throw lastErr || new Error("AI request failed after retries");
}

async function freeChatCompletion(
  messages: { role: string; content: string | unknown[] }[],
  maxTokens: number,
  action: string = "chat"
): Promise<string> {
  const systemMsg = messages.find((m) => m.role === "system");
  const systemText = systemMsg ? (systemMsg.content as string) : "";
  const convoMsgs = messages.filter((m) => m.role !== "system");

  let combined = systemText ? `${systemText}\n\n` : "";
  for (const m of convoMsgs) {
    const text = typeof m.content === "string" ? m.content : JSON.stringify(m.content);
    combined += `${m.role === "user" ? "User" : "Assistant"}: ${text}\n`;
  }
  combined += "Assistant: ";

  // For large requests (PDFs with many items), use chunked generation
  const userText = convoMsgs.filter((m) => m.role === "user").pop();
  const userPrompt = userText ? (typeof userText.content === "string" ? userText.content : "") : "";
  const countMatch = userPrompt.match(/\b(\d{2,4})\b/);
  const requestedCount = countMatch ? parseInt(countMatch[1], 10) : 0;

  if (maxTokens > 2000 && requestedCount > 20) {
    return await chunkedGeneration(systemText, userPrompt, requestedCount);
  }

  // Use fast model for chat (quick responses), standard model for PDFs (better quality)
  const model = action === "pdf" ? "openai" : "openai-fast";
  return await pollinationsGet(combined, model);
}

// Generate large numbered lists in sequential chunks (e.g. 60 MCQs in batches of 20) — v2
async function chunkedGeneration(systemText: string, userPrompt: string, totalCount: number): Promise<string> {
  const chunkSize = 20;
  const numChunks = Math.ceil(totalCount / chunkSize);
  const chunks: string[] = [];

  for (let i = 0; i < numChunks; i++) {
    const startNum = i * chunkSize + 1;
    const endNum = Math.min((i + 1) * chunkSize, totalCount);
    const thisChunk = endNum - startNum + 1;

    const chunkPrompt = `${systemText}\n\nThe user requested: ${userPrompt}\n\nGenerate ONLY items ${startNum} through ${endNum} (that is ${thisChunk} items). Continue with the exact same format as the user expects. Do NOT add any introduction or conclusion. Start directly with item ${startNum}.`;

    const chunk = await pollinationsGet(chunkPrompt + "\nAssistant: ");
    chunks.push(chunk);
    // Small delay between chunks to avoid rate limiting
    if (i < numChunks - 1) await new Promise((r) => setTimeout(r, 800));
  }

  return chunks.join("\n\n");
}

// ── Free image generation via Pollinations.ai (flux model for quality) ───────
async function generateImageFree(prompt: string): Promise<string> {
  const encoded = encodeURIComponent(prompt.trim().slice(0, 500));
  const seed = Math.floor(Math.random() * 99999);
  // Using flux model for higher quality, realistic images
  const url = `https://image.pollinations.ai/prompt/${encoded}?width=1024&height=1024&seed=${seed}&model=flux&nologo=true&enhance=true`;
  const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`Image generation failed (${res.status})`);
  const buf = await res.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return `data:image/jpeg;base64,${btoa(binary)}`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const body = (await req.json()) as ReqBody;
    const action: Action = body.action || "chat";
    const { userId, userRole, teacherId } = body;
    const studentId = body.studentId ?? null;
    const title = body.title || "New chat";
    const prompt = body.prompt || "";
    const history = Array.isArray(body.messages) ? body.messages : [];

    if (!userId || !teacherId) {
      return new Response(JSON.stringify({ error: "Missing userId or teacherId." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    // Ensure conversation exists
    let conversationId = body.conversationId;
    if (!conversationId) {
      const { data: conv, error: convErr } = await supabase
        .from("zynox_conversations")
        .insert({ user_role: userRole, user_id: userId, teacher_id: teacherId, student_id: studentId, title })
        .select("id").single();
      if (convErr || !conv) {
        return new Response(JSON.stringify({ error: "Failed to create conversation." }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      conversationId = conv.id;
    } else {
      await supabase.from("zynox_conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);
    }

    const lastUser = [...history].reverse().find((h) => h.role === "user");
    const userText = lastUser?.content || prompt;
    const userAttachment = lastUser?.attachment;

    // Persist user message
    await supabase.from("zynox_messages").insert({
      conversation_id: conversationId, role: "user", content: userText,
      attachment_name: userAttachment?.name ?? null,
      attachment_data: userAttachment?.data ?? null,
      attachment_kind: userAttachment?.kind ?? null,
    });

    let assistantText = "";
    let assistantImage: string | null = null;
    let assistantPdfDataUrl: string | null = null;

    if (action === "image") {
      try {
        assistantImage = await generateImageFree(userText || "a beautiful digital illustration");
        assistantText = "Here's the image you requested.";
      } catch (e) {
        return new Response(JSON.stringify({ error: `Image generation failed: ${(e as Error).message}` }),
          { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
    } else {
      // Chat / PDF — use free Pollinations text API
      const pdfInstruction = action === "pdf"
        ? `\n\nThe user wants this as a downloadable PDF document. IMPORTANT RULES:
1. Do NOT include or repeat the user's prompt/request in the PDF. Only output the actual content they asked for.
2. Use a clear document title on the first line.
3. For data/comparisons: use markdown tables (| Col1 | Col2 | format with separator row).
4. For explanatory content: use short paragraphs with section headings (use ## before headings).
5. For lists: use numbered lists (1. 2. 3.) for sequential items, or bullet points (- item) for unordered items.
6. If the user asks for N items (e.g. 60 MCQs, 100 records), you MUST generate ALL N items completely. Do NOT stop early or give a partial response. Count carefully and include every single item.
7. Do NOT use markdown code fences or HTML.
8. Do NOT add any meta-commentary like "Here is your document" or "I hope this helps". Output ONLY the document content.`
        : "";

      const apiMessages: { role: string; content: string | unknown[] }[] = [
        { role: "system", content: SYSTEM_PROMPT + pdfInstruction },
      ];
      for (const h of history.slice(-11, -1)) {
        if (h.role === "user" || h.role === "assistant") {
          // Strip markdown from history too for consistency
          apiMessages.push({ role: h.role, content: stripMarkdown(h.content) });
        }
      }
      const userContent = userText;
      if (userAttachment?.kind === "image" && userAttachment.data.startsWith("data:image")) {
        // Pollinations text API doesn't support vision; describe that an image was attached
        apiMessages.push({ role: "user", content: `${userContent}\n\n[User attached an image: ${userAttachment.name}]` });
      } else {
        apiMessages.push({ role: "user", content: userContent });
      }

      assistantText = await freeChatCompletion(apiMessages, action === "pdf" ? 8000 : 1000, action);

      if (!assistantText) {
        return new Response(JSON.stringify({ error: "Empty response from AI." }),
          { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      // Strip markdown from chat responses (but keep for PDF since we parse tables)
      if (action === "chat") {
        assistantText = stripMarkdownChat(assistantText);
      }

      if (action === "pdf") {
        let pdfName = title.replace(/^PDF:\s*/, "") || "Zynox Document";
        if (!pdfName.toLowerCase().endsWith(".pdf")) pdfName += ".pdf";
        assistantPdfDataUrl = await generatePdfDataUrl(pdfName.replace(/\.pdf$/i, ""), assistantText);
        assistantText = "Here's your PDF document. Click below to download it.";
      }
    }

    // Persist assistant message
    let pdfAttachmentName: string | null = null;
    if (assistantPdfDataUrl) {
      pdfAttachmentName = title.replace(/^PDF:\s*/, "") || "Zynox Document";
      if (!pdfAttachmentName.toLowerCase().endsWith(".pdf")) pdfAttachmentName += ".pdf";
    }

    await supabase.from("zynox_messages").insert({
      conversation_id: conversationId, role: "assistant", content: assistantText,
      attachment_name: pdfAttachmentName,
      attachment_data: assistantImage ?? assistantPdfDataUrl ?? null,
      attachment_kind: assistantImage ? "image" : assistantPdfDataUrl ? "pdf" : null,
    });

    return new Response(
      JSON.stringify({ ok: true, conversationId, text: assistantText, imageUrl: assistantImage, pdfDataUrl: assistantPdfDataUrl }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message || "Internal error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
