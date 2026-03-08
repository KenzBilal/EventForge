import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, TextInput, ActivityIndicator
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../../lib/supabase';

export default function ApplyVolunteer() {
  const { roleId, eventId } = useLocalSearchParams();
  const router = useRouter();
  const [role, setRole] = useState(null);
  const [event, setEvent] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [alreadyApplied, setAlreadyApplied] = useState(false);

  useEffect(() => { fetchData(); }, [roleId]);

  async function fetchData() {
    const { data: { user } } = await supabase.auth.getUser();

    const { data: roleData } = await supabase
      .from('volunteer_roles').select('*').eq('id', roleId).single();

    const { data: eventData } = await supabase
      .from('events').select('*').eq('id', eventId).single();

    const { data: existing } = await supabase
      .from('volunteer_applications')
      .select('id')
      .eq('role_id', roleId)
      .eq('user_id', user.id)
      .single();

    setRole(roleData);
    setEvent(eventData);
    setAlreadyApplied(!!existing);
    setLoading(false);
  }

  async function handleApply() {
    if (!message.trim()) { alert('Please write a message explaining why you want to volunteer'); return; }
    setSubmitting(true);

    const { data: { user } } = await supabase.auth.getUser();

    const { error } = await supabase.from('volunteer_applications').insert({
      event_id: eventId,
      role_id: roleId,
      user_id: user.id,
      message,
      status: 'pending',
    });

    setSubmitting(false);
    if (error) {
      alert('Error: ' + error.message);
    } else {
      alert('Application submitted! 🎉 The organizer will review it soon.');
      router.back();
    }
  }

  if (loading) return <View style={styles.centered}><ActivityIndicator size="large" color="#6C63FF" /></View>;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Volunteer Application</Text>
      </View>

      <View style={styles.content}>
        {/* Role Info */}
        <View style={styles.roleCard}>
          <Text style={styles.roleLabel}>Applying for</Text>
          <Text style={styles.roleTitle}>{role?.title}</Text>
          <Text style={styles.eventName}>📅 {event?.title}</Text>
          {role?.description && <Text style={styles.roleDesc}>{role.description}</Text>}
          {role?.requirements && (
            <View style={styles.requirementsBox}>
              <Text style={styles.requirementsLabel}>Requirements:</Text>
              <Text style={styles.requirementsText}>{role.requirements}</Text>
            </View>
          )}
          {role?.max_volunteers && (
            <Text style={styles.spotsText}>👥 Max {role.max_volunteers} volunteers</Text>
          )}
        </View>

        {alreadyApplied ? (
          <View style={styles.alreadyApplied}>
            <Text style={styles.alreadyAppliedEmoji}>✅</Text>
            <Text style={styles.alreadyAppliedText}>You already applied for this role!</Text>
            <Text style={styles.alreadyAppliedSubtext}>The organizer will review your application soon.</Text>
          </View>
        ) : (
          <View style={styles.form}>
            <Text style={styles.formTitle}>Your Application</Text>

            <Text style={styles.label}>Why do you want to volunteer for this role? *</Text>
            <TextInput
              style={[styles.input, styles.textarea]}
              placeholder="Tell the organizer about yourself, your experience, and why you're interested in this role..."
              value={message}
              onChangeText={setMessage}
              multiline
              numberOfLines={6}
            />

            <TouchableOpacity
              style={styles.submitButton}
              onPress={handleApply}
              disabled={submitting}
            >
              {submitting
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.submitButtonText}>Submit Application 🙋</Text>
              }
            </TouchableOpacity>
          </View>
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
  title: { fontSize: 24, fontWeight: '800', color: '#fff' },
  content: { padding: 16 },
  roleCard: {
    backgroundColor: '#fff', borderRadius: 12,
    padding: 16, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  roleLabel: { fontSize: 12, color: '#999', fontWeight: '600', marginBottom: 4 },
  roleTitle: { fontSize: 20, fontWeight: '800', color: '#333', marginBottom: 4 },
  eventName: { fontSize: 14, color: '#6C63FF', fontWeight: '600', marginBottom: 8 },
  roleDesc: { fontSize: 14, color: '#666', lineHeight: 20, marginBottom: 8 },
  requirementsBox: { backgroundColor: '#f8f8ff', borderRadius: 8, padding: 10, marginBottom: 8 },
  requirementsLabel: { fontSize: 12, fontWeight: '600', color: '#999', marginBottom: 4 },
  requirementsText: { fontSize: 13, color: '#555' },
  spotsText: { fontSize: 13, color: '#999' },
  alreadyApplied: { alignItems: 'center', padding: 32, backgroundColor: '#fff', borderRadius: 12 },
  alreadyAppliedEmoji: { fontSize: 48, marginBottom: 12 },
  alreadyAppliedText: { fontSize: 18, fontWeight: '700', color: '#333', marginBottom: 8 },
  alreadyAppliedSubtext: { fontSize: 14, color: '#999', textAlign: 'center' },
  form: { backgroundColor: '#fff', borderRadius: 12, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  formTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', color: '#555', marginBottom: 8 },
  input: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 10, padding: 12, fontSize: 14, backgroundColor: '#fafafa' },
  textarea: { height: 140, textAlignVertical: 'top' },
  submitButton: { backgroundColor: '#6C63FF', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 16 },
  submitButtonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});