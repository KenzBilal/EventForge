import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, TextInput, ActivityIndicator
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../lib/supabase';

export default function QA() {
  const { eventId } = useLocalSearchParams();
  const router = useRouter();
  const [event, setEvent] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isOrganizer, setIsOrganizer] = useState(false);
  const [userId, setUserId] = useState(null);
  const [newQuestion, setNewQuestion] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [answeringId, setAnsweringId] = useState(null);
  const [answerText, setAnswerText] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [upvotes, setUpvotes] = useState({});

  useEffect(() => { fetchData(); }, [eventId]);

  async function fetchData() {
  const { data: { user } } = await supabase.auth.getUser();
  setUserId(user?.id);

  const { data: eventData } = await supabase
    .from('events').select('*').eq('id', eventId).single();
  setEvent(eventData);
  setIsOrganizer(user?.id === eventData?.organizer_id);

 const { data: questionsData } = await supabase
  .from('questions')
  .select('*')
  .eq('event_id', eventId)
  .order('upvotes', { ascending: false });


  const { data: upvotesData } = await supabase
    .from('question_upvotes')
    .select('*')
    .eq('user_id', user?.id);

  const upvotesMap = {};
  (upvotesData || []).forEach(u => { upvotesMap[u.question_id] = true; });

  setQuestions(questionsData || []);
  setUpvotes(upvotesMap);
  setLoading(false);
}

 async function handleSubmitQuestion() {
  if (!newQuestion.trim()) { alert('Please enter a question'); return; }
  setSubmitting(true);

  const { data: { user } } = await supabase.auth.getUser();

  const { error } = await supabase.from('questions').insert({
    event_id: eventId,
    user_id: user?.id,
    question: newQuestion.trim(),
    is_anonymous: isAnonymous,
  });

  if (error) { alert('Error: ' + error.message); }
  else {
    setNewQuestion('');
    setIsAnonymous(false);
    fetchData();
  }
  setSubmitting(false);
}
  async function handleUpvote(questionId) {
    if (upvotes[questionId]) {
      await supabase.from('question_upvotes').delete()
        .eq('question_id', questionId).eq('user_id', userId);
      await supabase.from('questions')
        .update({ upvotes: questions.find(q => q.id === questionId).upvotes - 1 })
        .eq('id', questionId);
    } else {
      await supabase.from('question_upvotes').insert({
        question_id: questionId, user_id: userId
      });
      await supabase.from('questions')
        .update({ upvotes: questions.find(q => q.id === questionId).upvotes + 1 })
        .eq('id', questionId);
    }
    fetchData();
  }

  async function handleAnswer(questionId) {
    if (!answerText.trim()) { alert('Enter an answer'); return; }

    await supabase.from('questions').update({
      answer: answerText.trim(),
      answered_by: userId,
      is_answered: true,
    }).eq('id', questionId);

    setAnsweringId(null);
    setAnswerText('');
    fetchData();
  }

  async function deleteQuestion(questionId) {
    const confirm = window.confirm('Delete this question?');
    if (!confirm) return;
    await supabase.from('questions').delete().eq('id', questionId);
    fetchData();
  }

  const filteredQuestions = questions.filter(q => {
    if (activeTab === 'answered') return q.is_answered;
    if (activeTab === 'unanswered') return !q.is_answered;
    return true;
  });

  if (loading) return <View style={styles.centered}><ActivityIndicator size="large" color="#6C63FF" /></View>;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Q&A</Text>
        <Text style={styles.eventName} numberOfLines={1}>{event?.title}</Text>
      </View>

      <View style={styles.content}>
        {/* Ask Question Box */}
        <View style={styles.askBox}>
          <Text style={styles.askTitle}>💬 Ask a Question</Text>
          <TextInput
            style={styles.askInput}
            placeholder="What would you like to know?"
            value={newQuestion}
            onChangeText={setNewQuestion}
            multiline
            numberOfLines={3}
          />
          <View style={styles.askFooter}>
            <TouchableOpacity
              style={styles.anonToggle}
              onPress={() => setIsAnonymous(!isAnonymous)}
            >
              <View style={[styles.checkbox, isAnonymous && styles.checkboxActive]}>
                {isAnonymous && <Text style={styles.checkmark}>✓</Text>}
              </View>
              <Text style={styles.anonLabel}>Ask anonymously</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.submitBtn}
              onPress={handleSubmitQuestion}
              disabled={submitting}
            >
              {submitting
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={styles.submitBtnText}>Ask →</Text>
              }
            </TouchableOpacity>
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.tabs}>
          {[
            { key: 'all', label: `All (${questions.length})` },
            { key: 'unanswered', label: `Unanswered (${questions.filter(q => !q.is_answered).length})` },
            { key: 'answered', label: `Answered (${questions.filter(q => q.is_answered).length})` },
          ].map(tab => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tab, activeTab === tab.key && styles.tabActive]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Questions List */}
        {filteredQuestions.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>💬</Text>
            <Text style={styles.emptyText}>No questions yet</Text>
            <Text style={styles.emptySubtext}>Be the first to ask!</Text>
          </View>
        ) : (
          filteredQuestions.map(q => (
            <View key={q.id} style={[styles.questionCard, q.is_answered && styles.questionCardAnswered]}>
              {/* Question Header */}
              <View style={styles.questionHeader}>
                <View style={styles.authorRow}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                     {q.is_anonymous ? '?' : '👤'}
                    </Text>
                  </View>
                  <View>
                    <Text style={styles.authorName}>
                      {q.is_anonymous ? 'Anonymous' : 'Attendee'}
                    </Text>
                    <Text style={styles.questionTime}>
                      {new Date(q.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                </View>
                {q.is_answered && (
                  <View style={styles.answeredBadge}>
                    <Text style={styles.answeredBadgeText}>✅ Answered</Text>
                  </View>
                )}
              </View>

              {/* Question Text */}
              <Text style={styles.questionText}>{q.question}</Text>

              {/* Answer */}
              {q.is_answered && q.answer && (
                <View style={styles.answerBox}>
                  <Text style={styles.answerLabel}>💡 Answer</Text>
                  <Text style={styles.answerText}>{q.answer}</Text>
                </View>
              )}

              {/* Answer Input (organizer) */}
              {isOrganizer && !q.is_answered && answeringId === q.id && (
                <View style={styles.answerInputBox}>
                  <TextInput
                    style={styles.answerInput}
                    placeholder="Type your answer..."
                    value={answerText}
                    onChangeText={setAnswerText}
                    multiline
                    autoFocus
                  />
                  <View style={styles.answerInputFooter}>
                    <TouchableOpacity onPress={() => setAnsweringId(null)}>
                      <Text style={styles.cancelText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.submitAnswerBtn}
                      onPress={() => handleAnswer(q.id)}
                    >
                      <Text style={styles.submitAnswerBtnText}>Post Answer</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* Actions */}
              <View style={styles.questionActions}>
                <TouchableOpacity
                  style={styles.upvoteBtn}
                  onPress={() => handleUpvote(q.id)}
                >
                  <Text style={[styles.upvoteIcon, upvotes[q.id] && styles.upvotedIcon]}>
                    {upvotes[q.id] ? '▲' : '△'}
                  </Text>
                  <Text style={[styles.upvoteCount, upvotes[q.id] && styles.upvotedCount]}>
                    {q.upvotes}
                  </Text>
                </TouchableOpacity>

                {isOrganizer && !q.is_answered && answeringId !== q.id && (
                  <TouchableOpacity
                    style={styles.answerBtn}
                    onPress={() => { setAnsweringId(q.id); setAnswerText(''); }}
                  >
                    <Text style={styles.answerBtnText}>💡 Answer</Text>
                  </TouchableOpacity>
                )}

                {(isOrganizer || q.user_id === userId) && (
                  <TouchableOpacity onPress={() => deleteQuestion(q.id)}>
                    <Text style={styles.deleteText}>🗑</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f8ff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { backgroundColor: '#6C63FF', padding: 24, paddingTop: 60 },
  backText: { color: '#fff', fontSize: 16, marginBottom: 8 },
  title: { fontSize: 26, fontWeight: '800', color: '#fff' },
  eventName: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  content: { padding: 16 },
  askBox: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  askTitle: { fontSize: 15, fontWeight: '700', color: '#333', marginBottom: 10 },
  askInput: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 10, padding: 12, fontSize: 14, backgroundColor: '#fafafa', minHeight: 80, textAlignVertical: 'top', marginBottom: 10 },
  askFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  anonToggle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkbox: { width: 20, height: 20, borderRadius: 5, borderWidth: 2, borderColor: '#e0e0e0', justifyContent: 'center', alignItems: 'center' },
  checkboxActive: { backgroundColor: '#6C63FF', borderColor: '#6C63FF' },
  checkmark: { color: '#fff', fontSize: 12, fontWeight: '700' },
  anonLabel: { fontSize: 13, color: '#666' },
  submitBtn: { backgroundColor: '#6C63FF', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8 },
  submitBtnText: { color: '#fff', fontWeight: '700' },
  tabs: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, marginBottom: 12, overflow: 'hidden' },
  tab: { flex: 1, padding: 10, alignItems: 'center' },
  tabActive: { backgroundColor: '#6C63FF' },
  tabText: { color: '#999', fontWeight: '600', fontSize: 11 },
  tabTextActive: { color: '#fff' },
  emptyState: { alignItems: 'center', padding: 48 },
  emptyEmoji: { fontSize: 48, marginBottom: 16 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#333' },
  emptySubtext: { fontSize: 14, color: '#999', marginTop: 8 },
  questionCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  questionCardAnswered: { borderLeftWidth: 3, borderLeftColor: '#22c55e' },
  questionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#6C63FF20', justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 14, fontWeight: '700', color: '#6C63FF' },
  authorName: { fontSize: 13, fontWeight: '600', color: '#333' },
  questionTime: { fontSize: 11, color: '#999' },
  answeredBadge: { backgroundColor: '#22c55e15', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  answeredBadgeText: { fontSize: 11, color: '#22c55e', fontWeight: '600' },
  questionText: { fontSize: 15, color: '#333', lineHeight: 22, marginBottom: 10 },
  answerBox: { backgroundColor: '#22c55e08', borderRadius: 8, padding: 12, marginBottom: 10, borderLeftWidth: 3, borderLeftColor: '#22c55e' },
  answerLabel: { fontSize: 12, fontWeight: '700', color: '#22c55e', marginBottom: 4 },
  answerText: { fontSize: 14, color: '#444', lineHeight: 20 },
  answerInputBox: { backgroundColor: '#fafafa', borderRadius: 8, padding: 12, marginBottom: 10 },
  answerInput: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, padding: 10, fontSize: 14, minHeight: 80, textAlignVertical: 'top', marginBottom: 8 },
  answerInputFooter: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  cancelText: { color: '#999', fontWeight: '600', padding: 8 },
  submitAnswerBtn: { backgroundColor: '#22c55e', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  submitAnswerBtnText: { color: '#fff', fontWeight: '700' },
  questionActions: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  upvoteBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#f0f0f0', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6 },
  upvoteIcon: { fontSize: 14, color: '#999' },
  upvotedIcon: { color: '#6C63FF' },
  upvoteCount: { fontSize: 13, fontWeight: '700', color: '#999' },
  upvotedCount: { color: '#6C63FF' },
  answerBtn: { backgroundColor: '#22c55e15', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6 },
  answerBtnText: { fontSize: 13, color: '#22c55e', fontWeight: '600' },
  deleteText: { fontSize: 16 },
});