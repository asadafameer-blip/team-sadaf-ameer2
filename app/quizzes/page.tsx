'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  PlusCircle,
  Search,
  Eye,
  Edit,
  Trash2,
  FileText,
  Clock,
  HelpCircle,
  Award,
  X,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';

interface QuizQuestion {
  id?: string;
  type?: string;
  question?: string;
  prompt?: string;
}

interface Quiz {
  _id?: string;
  _rev?: string;
  id?: string | number;
  title?: string;
  description?: string;
  questions?: QuizQuestion[] | unknown[] | number;
  duration?: string | number;
  status?: string;
  attempts?: number;
  createdAt?: string;
  date?: string;
}

export default function AllQuizzesPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingEdit, setSavingEdit] = useState(false);

  // Modals state
  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'preview' | 'edit'>('preview');

  // Edit fields state
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editStatus, setEditStatus] = useState('Published');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadQuizzes() {
      try {
        const res = await fetch('/api/quizzes', {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!active) return;

        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data) ? data : data.quizzes || data.rows || [];
          setQuizzes(list);
        } else {
          console.error('Failed to fetch quizzes:', res.status);
        }
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        console.error('Error fetching quizzes:', err);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadQuizzes();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const handleDelete = async (id?: string | number) => {
    if (!id) return;
    if (!confirm('Are you sure you want to delete this quiz?')) return;

    try {
      const encodedId = encodeURIComponent(String(id));
      const res = await fetch(`/api/quizzes/${encodedId}`, {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setQuizzes((prev) => prev.filter((q) => (q._id || q.id) !== id));
      } else {
        alert(data.error || `Failed to delete quiz (${res.status})`);
      }
    } catch (err) {
      console.error('Error deleting quiz:', err);
      alert('Network error while deleting quiz');
    }
  };

  const handlePreview = (quiz: Quiz) => {
    setSelectedQuiz(quiz);
    setModalMode('preview');
    setIsModalOpen(true);
  };

  const handleEdit = (quiz: Quiz) => {
    setSelectedQuiz(quiz);
    setEditTitle(quiz.title || '');
    setEditDesc(quiz.description || '');
    setEditStatus(quiz.status || 'Published');
    setModalMode('edit');
    setIsModalOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedQuiz) return;
    const targetId = selectedQuiz._id || selectedQuiz.id;
    if (!targetId) return;

    try {
      setSavingEdit(true);
      const encodedId = encodeURIComponent(String(targetId));
      const res = await fetch(`/api/quizzes/${encodedId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editTitle,
          description: editDesc,
          status: editStatus,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setQuizzes((prev) =>
          prev.map((q) =>
            (q._id || q.id) === targetId
              ? {
                  ...q,
                  title: editTitle,
                  description: editDesc,
                  status: editStatus,
                  _rev: data.rev || q._rev,
                }
              : q
          )
        );
        setIsModalOpen(false);
      } else {
        alert(data.error || `Failed to update quiz (${res.status})`);
      }
    } catch (err) {
      console.error('Error updating quiz:', err);
      alert('Network error while updating quiz');
    } finally {
      setSavingEdit(false);
    }
  };

  const filteredQuizzes = quizzes.filter((q) =>
    (q.title || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 sm:space-y-8 p-4 sm:p-6 lg:p-8 pb-16 bg-white min-h-full">
      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
            Quiz Management Directory
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Browse, test preview, update or remove your instructor quiz modules.
          </p>
        </div>
        <Link href="/quizzes/create" className="w-full sm:w-auto">
          <Button className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white gap-2 font-medium shadow-xs shadow-indigo-500/20 text-xs sm:text-sm h-10 px-4 rounded-xl">
            <PlusCircle className="w-4 h-4" /> Create New Quiz
          </Button>
        </Link>
      </div>

      {/* Search Input Bar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
        <Search className="w-4 h-4 text-slate-400 shrink-0 ml-1" />
        <Input
          placeholder="Search quiz by title..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="bg-transparent border-none focus-visible:ring-0 text-slate-800 text-sm placeholder:text-slate-400 p-0 h-auto"
        />
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-slate-400 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
          <p className="text-sm font-medium">Fetching quizzes from CouchDB database...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {filteredQuizzes.length > 0 ? (
            filteredQuizzes.map((quiz) => {
              const quizId = quiz._id || quiz.id;
              const questionCount = Array.isArray(quiz.questions)
                ? quiz.questions.length
                : quiz.questions || 0;
              const durationStr =
                typeof quiz.duration === 'number'
                  ? `${quiz.duration} mins`
                  : quiz.duration || '30 mins';
              const displayDate = quiz.createdAt
                ? new Date(quiz.createdAt).toLocaleDateString()
                : quiz.date || 'Today';

              return (
                <Card
                  key={String(quizId)}
                  className="bg-white border-slate-200 shadow-xs hover:shadow-md transition rounded-2xl flex flex-col justify-between"
                >
                  <CardContent className="p-4 sm:p-6 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug truncate">
                            {quiz.title || 'Untitled Quiz'}
                          </h3>
                          <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                            {quiz.description || 'No description'}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                          quiz.status === 'Draft'
                            ? 'bg-slate-100 text-slate-600 border border-slate-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {quiz.status || 'Active'}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600 font-medium">
                      <div className="flex items-center gap-1.5 bg-slate-50 p-2 rounded-lg">
                        <HelpCircle className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        <span className="truncate">{questionCount} Qs</span>
                      </div>
                      <div className="flex items-center gap-1.5 bg-slate-50 p-2 rounded-lg">
                        <Clock className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        <span className="truncate">{durationStr}</span>
                      </div>
                      <div className="flex items-center gap-1.5 bg-slate-50 p-2 rounded-lg">
                        <Award className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        <span className="truncate">{quiz.attempts || 0} Std</span>
                      </div>
                    </div>
                  </CardContent>

                  <div className="px-4 sm:px-6 py-3 bg-slate-50/70 border-t border-slate-100 rounded-b-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400 font-medium">Created: {displayDate}</span>
                    <div className="flex items-center gap-1 w-full sm:w-auto justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handlePreview(quiz)}
                        className="text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 h-8 px-2 gap-1 font-medium"
                      >
                        <Eye className="w-3.5 h-3.5" /> Preview
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(quiz)}
                        className="text-slate-600 hover:text-blue-600 hover:bg-blue-50 h-8 px-2 gap-1 font-medium"
                      >
                        <Edit className="w-3.5 h-3.5" /> Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(quizId)}
                        className="text-rose-500 hover:text-rose-700 hover:bg-rose-50 h-8 px-2 gap-1 font-medium"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })
          ) : (
            <div className="col-span-full bg-white p-12 text-center rounded-2xl border border-slate-200">
              <p className="text-sm text-slate-400">No quizzes found in database.</p>
            </div>
          )}
        </div>
      )}

      {/* Interactive Modal for Preview & Edit */}
      {isModalOpen && selectedQuiz && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {modalMode === 'preview' ? 'Quiz Preview Details' : 'Edit Quiz Information'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalMode === 'preview' ? (
              <div className="space-y-3 text-sm text-slate-700">
                <div>
                  <span className="text-xs font-bold text-slate-400 uppercase">Title</span>
                  <p className="font-semibold text-slate-900 text-base">
                    {selectedQuiz.title || 'Untitled Quiz'}
                  </p>
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-400 uppercase">Description</span>
                  <p className="text-slate-600 mt-0.5">
                    {selectedQuiz.description || 'No description'}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div className="bg-slate-50 p-3 rounded-xl">
                    <span className="text-xs text-slate-400">Total Questions</span>
                    <p className="font-bold text-slate-800">
                      {Array.isArray(selectedQuiz.questions)
                        ? selectedQuiz.questions.length
                        : selectedQuiz.questions || 0}{' '}
                      Questions
                    </p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl">
                    <span className="text-xs text-slate-400">Time Duration</span>
                    <p className="font-bold text-slate-800">
                      {typeof selectedQuiz.duration === 'number'
                        ? `${selectedQuiz.duration} mins`
                        : selectedQuiz.duration || '30 mins'}
                    </p>
                  </div>
                </div>

                {Array.isArray(selectedQuiz.questions) && selectedQuiz.questions.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <span className="text-xs font-bold text-slate-400 uppercase">Questions</span>
                    <div className="space-y-1.5">
                      {selectedQuiz.questions.map((q, idx) => (
                        <div
                          key={q.id || idx}
                          className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs"
                        >
                          <span className="font-semibold text-slate-800">
                            Q{idx + 1}: {q.question || q.prompt || 'Question'}
                          </span>
                          {q.type && (
                            <span className="ml-2 text-indigo-600 font-medium">({q.type})</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Quiz Title</label>
                  <Input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="mt-1 bg-white border-slate-300 text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Description</label>
                  <textarea
                    rows={3}
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    className="mt-1 w-full p-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="mt-1 w-full p-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900"
                  >
                    <option value="Published">Published</option>
                    <option value="Draft">Draft</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="outline" onClick={() => setIsModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSaveEdit}
                    disabled={savingEdit}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white"
                  >
                    {savingEdit ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}