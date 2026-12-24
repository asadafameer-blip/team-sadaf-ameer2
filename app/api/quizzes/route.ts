import { NextResponse } from 'next/server';

const COUCHDB_URL = process.env.COUCHDB_URL || 'http://127.0.0.1:5984';
const DB_NAME = process.env.COUCHDB_DB_NAME || 'quizzes';

function getAuthHeader() {
  const user = process.env.COUCHDB_USER || 'S.AMEER123';

  const pass = process.env.COUCHDB_PASSWORD || 'S.ameer10034';
  return 'Basic ' + Buffer.from(`${user}:${pass}`).toString('base64');
}

interface CouchDoc {
  _id: string;
  _rev?: string;
  [key: string]: unknown;
}

interface CouchRow {
  doc?: CouchDoc | null;
}

async function ensureDb(): Promise<{ ok: boolean; error?: string }> {
  const headers = { Authorization: getAuthHeader() };
  const check = await fetch(`${COUCHDB_URL}/${DB_NAME}`, { headers, cache: 'no-store' });
  if (check.ok) return { ok: true };

  if (check.status === 404) {
    const create = await fetch(`${COUCHDB_URL}/${DB_NAME}`, { method: 'PUT', headers });
    if (create.ok) return { ok: true };
    const errText = await create.text();
    return { ok: false, error: `DB create failed (${create.status}): ${errText}` };
  }

  const errText = await check.text();
  return { ok: false, error: `CouchDB auth/connection failed (${check.status}): ${errText}` };
}

export async function GET() {
  try {
    const dbCheck = await ensureDb();
    if (!dbCheck.ok) {
      return NextResponse.json({ error: dbCheck.error }, { status: 500 });
    }

    const res = await fetch(`${COUCHDB_URL}/${DB_NAME}/_all_docs?include_docs=true`, {
      headers: { Authorization: getAuthHeader() },
      cache: 'no-store',
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json({ error: data.reason || 'Failed to load quizzes' }, { status: res.status });
    }

    const quizzes = Array.isArray(data.rows)
      ? data.rows
          .filter((row: CouchRow) => row.doc && !row.doc._id.startsWith('_design/'))
          .map((row: CouchRow) => ({
            ...row.doc,
            id: row.doc!._id,
            _id: row.doc!._id,
          }))
      : [];

    return NextResponse.json(quizzes, { status: 200 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'CouchDB unreachable';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const dbCheck = await ensureDb();
    if (!dbCheck.ok) {
      return NextResponse.json({ error: dbCheck.error }, { status: 500 });
    }

    const body = await request.json();
    const docId = `quiz_${Date.now()}`;

    const payload = {
      title: body.title || 'Untitled Quiz',
      description: body.description || '',
      duration: body.duration ?? 30,
      status: body.status || 'Published',
      attempts: body.attempts ?? 0,
      questions: Array.isArray(body.questions) ? body.questions : [],
      createdAt: body.createdAt || new Date().toISOString(),
    };

    const dbRes = await fetch(`${COUCHDB_URL}/${DB_NAME}/${encodeURIComponent(docId)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: getAuthHeader(),
      },
      body: JSON.stringify(payload),
    });

    const result = await dbRes.json().catch(() => ({}));
    if (!dbRes.ok) {
      return NextResponse.json(
        { error: result.reason || `CouchDB PUT failed (${dbRes.status})` },
        { status: dbRes.status }
      );
    }

    return NextResponse.json({ success: true, id: docId, _id: docId, ...result }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Save failed';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}