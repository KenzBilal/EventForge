import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, TextInput, ActivityIndicator
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../lib/supabase';

export default function Polls() {
  const { eventId } = useLocalSearchParams();
  const router = useRouter();
  const [event, setEvent] = useState(null);
  const [polls, setPolls] = useState([]);
  const [votes, setVotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [isOrganizer, setIsOrganizer] = useState(false);
  const [showAddPoll, setShowAddPoll] = useState(false);
  const [newPoll, setNewPoll] = useState({ question: '', options: ['', ''] });
  const [userId, setUserId] = useState(null);

  useEffect(() => { fetchData(); }, [eventId]);

  async function fetchData() {
    const { data: { user } } = await supabase.auth.getUser();
    setUserId(user?.id);

    const { data: eventData } = await supabase
      .from('events').select('*').eq('id', eventId).single();
    setEvent(eventData);
    setIsOrganizer(user?.id === eventData?.organizer_id);

    const { data: pollsData } = await supabase
      .from('polls').select('*').eq('event_id', eventId)
      .order('created_at', { ascending: false });

    const { data: votesData } = await supabase
      .from('poll_votes').select('*').eq('user_id', user?.id);

    const votesMap = {};
    (votesData || []).forEach(v => { votesMap[v.poll_id] = v.option_index; });

    const { data: allVotes } = await supabase
      .from('poll_votes').select('*');

    const pollsWithVotes = (pollsData || []).map(poll => {
      const pollVotes = (allVotes || []).filter(v => v.poll_id === poll.id);
      const voteCounts = poll.options.map((_, i) =>
        pollVotes.filter(v => v.option_index === i).length
      );
      return { ...poll, voteCounts, totalVotes: pollVotes.length };
    });

    setPolls(pollsWithVotes);
    setVotes(votesMap);
    setLoading(false);
  }

  async function handleVote(pollId, optionIndex) {
    if (votes[pollId] !== undefined) {
      alert('You already voted on this poll!');
      return;
    }

    const { error } = await supabase.from('poll_votes').insert({
      poll_id: pollId,
      user_id: userId,
      option_index: optionIndex,
    });

    if (error) { alert('Error: ' + error.message); return; }
    fetchData();
  }

  async function handleAddPoll() {
    if (!newPoll.question.trim()) { alert('Question is required'); return; }
    const validOptions = newPoll.options.filter(o => o.trim());
    if (validOptions.length < 2) { alert('At least 2 options required'); return; }

    const { error } = await supabase.from('polls').insert({
      event_id: eventId,
      question: newPoll.question,
      options: validOptions,
      is_active: true,
    });

    if (error) { alert('Error: ' + error.message); return; }
    setNewPoll({ question: '', options: ['', ''] });
    setShowAddPoll(false);
    fetchData();
  }

  async function togglePoll(pollId, isActive) {
    await supabase.from('polls').update({ is_active: !isActive }).eq('id', pollId);
    fetchData();
  }

  async function deletePoll(pollId) {
    const confirm = window.confirm('Delete this poll?');
    if (!confirm) return;
    await supabase.from('polls').delete().eq('id', pollId);
    fetchData();
  }

  function addOption() {
    setNewPoll(p => ({ ...p, options: [...p.options, ''] }));
  }

  function updateOption(index, value) {
    setNewPoll(p => {
      const options = [...p.options];
      options[index] = value;
      return { ...p, options };
    });
  }

  function removeOption(index) {
    setNewPoll(p => ({
      ...p,
      options: p.options.filter((_, i) => i !== index)
    }));
  }

  if (loading) return <View style={styles.centered}><ActivityIndicator size="large" color="#6C63FF" /></View>;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Live Polls</Text>
        <Text style={styles.eventName} numberOfLines={1}>{event?.title}</Text>
      </View>

      <View style={styles.content}>
        {isOrganizer && (
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setShowAddPoll(!showAddPoll)}
          >
            <Text style={styles.addButtonText}>
              {showAddPoll ? '✕ Cancel' : '+ Create Poll'}
            </Text>
          </TouchableOpacity>
        )}

        {/* Add Poll Form */}
        {showAddPoll && (
          <View style={styles.addPollForm}>
            <Text style={styles.formTitle}>New Poll</Text>

            <Text style={styles.label}>Question *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Which topic should we cover next?"
              value={newPoll.question}
              onChangeText={v => setNewPoll(p => ({ ...p, question: v }))}
            />

            <Text style={styles.label}>Options</Text>
            {newPoll.options.map((opt, index) => (
              <View key={index} style={styles.optionRow}>
                <TextInput
                  style={[styles.input, styles.optionInput]}
                  placeholder={`Option ${index + 1}`}
                  value={opt}
                  onChangeText={v => updateOption(index, v)}
                />
                {newPoll.options.length > 2 && (
                  <TouchableOpacity onPress={() => removeOption(index)} style={styles.removeOption}>
                    <Text style={styles.removeOptionText}>✕</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}

            <TouchableOpacity style={styles.addOptionButton} onPress={addOption}>
              <Text style={styles.addOptionText}>+ Add Option</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.saveButton} onPress={handleAddPoll}>
              <Text style={styles.saveButtonText}>Launch Poll 🗳️</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Polls List */}
        {polls.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🗳️</Text>
            <Text style={styles.emptyText}>No polls yet</Text>
            <Text style={styles.emptySubtext}>
              {isOrganizer ? 'Create a poll to engage your audience!' : 'No active polls right now'}
            </Text>
          </View>
        ) : (
          polls.map(poll => {
            const userVote = votes[poll.id];
            const hasVoted = userVote !== undefined;
            const maxVotes = Math.max(...(poll.voteCounts || [1]));

            return (
              <View key={poll.id} style={styles.pollCard}>
                {/* Poll Header */}
                <View style={styles.pollHeader}>
                  <View style={styles.pollStatus}>
                    <View style={[styles.statusDot, { backgroundColor: poll.is_active ? '#22c55e' : '#999' }]} />
                    <Text style={styles.statusText}>{poll.is_active ? 'Live' : 'Ended'}</Text>
                  </View>
                  {isOrganizer && (
                    <View style={styles.pollActions}>
                      <TouchableOpacity onPress={() => togglePoll(poll.id, poll.is_active)}>
                        <Text style={styles.pollActionText}>{poll.is_active ? '⏸ End' : '▶ Resume'}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => deletePoll(poll.id)} style={{ marginLeft: 12 }}>
                        <Text style={styles.pollActionText}>🗑</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>

                <Text style={styles.pollQuestion}>{poll.question}</Text>
                <Text style={styles.pollVoteCount}>{poll.totalVotes} vote{poll.totalVotes !== 1 ? 's' : ''}</Text>

                {/* Options */}
                <View style={styles.optionsList}>
                  {(poll.options || []).map((option, index) => {
                    const voteCount = poll.voteCounts?.[index] || 0;
                    const pct = poll.totalVotes > 0 ? Math.round((voteCount / poll.totalVotes) * 100) : 0;
                    const isSelected = userVote === index;
                    const isWinning = voteCount === maxVotes && voteCount > 0;

                    return (
                      <TouchableOpacity
                        key={index}
                        style={[
                          styles.option,
                          isSelected && styles.optionSelected,
                          !poll.is_active && styles.optionDisabled,
                        ]}
                        onPress={() => poll.is_active && !hasVoted && handleVote(poll.id, index)}
                        disabled={hasVoted || !poll.is_active}
                      >
                        <View style={styles.optionContent}>
                          <View style={styles.optionLeft}>
                            <View style={[styles.optionDot, isSelected && styles.optionDotSelected]} />
                            <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                              {option}
                            </Text>
                            {isWinning && hasVoted && <Text style={styles.winnerBadge}>🏆</Text>}
                          </View>
                          {hasVoted && (
                            <Text style={[styles.optionPct, isSelected && styles.optionPctSelected]}>
                              {pct}%
                            </Text>
                          )}
                        </View>

                        {/* Progress bar */}
                        {hasVoted && (
                          <View style={styles.optionProgress}>
                            <View style={[
                              styles.optionProgressFill,
                              { width: `${pct}%`, backgroundColor: isSelected ? '#6C63FF' : '#e0e0e0' }
                            ]} />
                          </View>
                        )}

                        {hasVoted && (
                          <Text style={styles.optionVoteCount}>{voteCount} vote{voteCount !== 1 ? 's' : ''}</Text>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {!hasVoted && poll.is_active && (
                  <Text style={styles.tapToVote}>Tap an option to vote</Text>
                )}
                {hasVoted && (
                  <Text style={styles.votedLabel}>✅ You voted</Text>
                )}
              </View>
            );
          })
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
  addButton: { backgroundColor: '#6C63FF', borderRadius: 12, padding: 14, alignItems: 'center', marginBottom: 16 },
  addButtonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  addPollForm: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  formTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', color: '#555', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 10, padding: 12, fontSize: 14, marginBottom: 8, backgroundColor: '#fafafa' },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  optionInput: { flex: 1 },
  removeOption: { padding: 8 },
  removeOptionText: { color: '#ef4444', fontSize: 16 },
  addOptionButton: { borderWidth: 1, borderColor: '#6C63FF', borderRadius: 10, padding: 10, alignItems: 'center', marginBottom: 12, borderStyle: 'dashed' },
  addOptionText: { color: '#6C63FF', fontWeight: '600' },
  saveButton: { backgroundColor: '#6C63FF', borderRadius: 10, padding: 14, alignItems: 'center' },
  saveButtonText: { color: '#fff', fontWeight: '700' },
  emptyState: { alignItems: 'center', padding: 48 },
  emptyEmoji: { fontSize: 48, marginBottom: 16 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#333' },
  emptySubtext: { fontSize: 14, color: '#999', marginTop: 8, textAlign: 'center' },
  pollCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 3 },
  pollHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  pollStatus: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 12, color: '#666', fontWeight: '600' },
  pollActions: { flexDirection: 'row', alignItems: 'center' },
  pollActionText: { fontSize: 13, color: '#6C63FF', fontWeight: '600' },
  pollQuestion: { fontSize: 17, fontWeight: '700', color: '#333', marginBottom: 6, lineHeight: 24 },
  pollVoteCount: { fontSize: 13, color: '#999', marginBottom: 16 },
  optionsList: { gap: 8 },
  option: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 12, padding: 12, backgroundColor: '#fafafa' },
  optionSelected: { borderColor: '#6C63FF', backgroundColor: '#6C63FF08' },
  optionDisabled: { opacity: 0.7 },
  optionContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  optionLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 8 },
  optionDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: '#e0e0e0' },
  optionDotSelected: { borderColor: '#6C63FF', backgroundColor: '#6C63FF' },
  optionText: { fontSize: 14, color: '#333', flex: 1 },
  optionTextSelected: { color: '#6C63FF', fontWeight: '600' },
  winnerBadge: { fontSize: 14 },
  optionPct: { fontSize: 14, fontWeight: '700', color: '#999' },
  optionPctSelected: { color: '#6C63FF' },
  optionProgress: { height: 6, backgroundColor: '#f0f0f0', borderRadius: 3, overflow: 'hidden', marginTop: 6 },
  optionProgressFill: { height: '100%', borderRadius: 3 },
  optionVoteCount: { fontSize: 11, color: '#999', marginTop: 4 },
  tapToVote: { fontSize: 12, color: '#999', textAlign: 'center', marginTop: 12 },
  votedLabel: { fontSize: 13, color: '#22c55e', textAlign: 'center', marginTop: 12, fontWeight: '600' },
});