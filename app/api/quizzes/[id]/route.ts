import { NextResponse } from 'next/server';

const COUCHDB_URL = process.env.COUCHDB_URL || 'http://127.0.0.1:5984';
const DB_NAME = process.env.COUCHDB_DB_NAME || 'quizzes';
const USERNAME = process.env.COUCHDB_USER || '';
const PASSWORD = process.env.COUCHDB_PASSWORD || '';

function getAuthHeader() {
  return 'Basic ' + Buffer.from(`${USERNAME}:${PASSWORD}`).toString('base64');
}

type RouteContext = { params: Promise<{ id: string }> };

// GET single quiz by ID
export async function GET(_req: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const res = await fetch(`${COUCHDB_URL}/${DB_NAME}/${encodeURIComponent(id)}`, {
      headers: { Authorization: getAuthHeader() },
      cache: 'no-store',
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json({ error: data.reason || 'Quiz not found' }, { status: res.status });
    }

    return NextResponse.json({ ...data, id: data._id }, { status: 200 });
  } catch (err) {
    console.error('GET /api/quizzes/[id] error:', err);
    return NextResponse.json({ error: 'Failed to load quiz' }, { status: 500 });
  }
}

// PUT update quiz by ID
export async function PUT(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as Record<string, unknown>;
    const encodedId = encodeURIComponent(id);

    const docRes = await fetch(`${COUCHDB_URL}/${DB_NAME}/${encodedId}`, {
      headers: { Authorization: getAuthHeader() },
      cache: 'no-store',
    });

    if (!docRes.ok) {
      return NextResponse.json({ error: 'Quiz not found' }, { status: 404 });
    }

    const existing = await docRes.json();
    const updatedDoc = {
      ...existing,
      ...body,
      _id: existing._id,
      _rev: existing._rev,
      updatedAt: new Date().toISOString(),
    };

    const updateRes = await fetch(`${COUCHDB_URL}/${DB_NAME}/${encodedId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: getAuthHeader(),
      },
      body: JSON.stringify(updatedDoc),
    });

    const result = await updateRes.json().catch(() => ({}));
    if (!updateRes.ok) {
      return NextResponse.json({ error: result.reason || 'Update failed' }, { status: updateRes.status });
    }

    return NextResponse.json({ success: true, ...result }, { status: 200 });
  } catch (err) {
    console.error('PUT /api/quizzes/[id] error:', err);
    return NextResponse.json({ error: 'Update failed' }, { status: 500 });
  }
}

// DELETE quiz by ID
export async function DELETE(_req: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const encodedId = encodeURIComponent(id);

    const docRes = await fetch(`${COUCHDB_URL}/${DB_NAME}/${encodedId}`, {
      headers: { Authorization: getAuthHeader() },
      cache: 'no-store',
    });

    if (!docRes.ok) {
      return NextResponse.json({ error: 'Quiz not found' }, { status: 404 });
    }

    const doc = await docRes.json();
    if (!doc._rev) {
      return NextResponse.json({ error: 'Missing _rev from CouchDB' }, { status: 409 });
    }

    const delRes = await fetch(
      `${COUCHDB_URL}/${DB_NAME}/${encodedId}?rev=${encodeURIComponent(doc._rev)}`,
      {
        method: 'DELETE',
        headers: { Authorization: getAuthHeader() },
      }
    );

    const result = await delRes.json().catch(() => ({}));
    if (!delRes.ok) {
      return NextResponse.json({ error: result.reason || 'Delete failed' }, { status: delRes.status });
    }

    return NextResponse.json({ success: true, ...result }, { status: 200 });
  } catch (err) {
    console.error('DELETE /api/quizzes/[id] error:', err);
    return NextResponse.json({ error: 'Delete failed' }, { status: 500 });
  }
}