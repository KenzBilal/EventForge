import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, TextInput, ActivityIndicator
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../../lib/supabase';

const CATEGORIES = ['Conference', 'Workshop', 'Meetup', 'Hackathon', 'Social', 'Religious', 'Sports', 'Other'];

export default function EditEvent() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '', description: '', location: '',
    category: '', start_date: '', end_date: '',
    max_attendees: '', is_public: true, status: 'draft',
  });

  useEffect(() => { fetchEvent(); }, [id]);

  async function fetchEvent() {
    const { data } = await supabase.from('events').select('*').eq('id', id).single();
    if (data) {
      setForm({
        title: data.title || '',
        description: data.description || '',
        location: data.location || '',
        category: data.category || '',
        start_date: data.start_date || '',
        end_date: data.end_date || '',
        max_attendees: data.max_attendees?.toString() || '',
        is_public: data.is_public,
        status: data.status,
      });
    }
    setLoading(false);
  }

  function update(key, value) {
    setForm(prev => ({ ...prev, [key]: value }));
  }

  async function handleSave(status) {
    if (!form.title) { alert('Title is required'); return; }
    setSaving(true);

    const { error } = await supabase.from('events').update({
      title: form.title,
      description: form.description,
      location: form.location,
      category: form.category,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      max_attendees: form.max_attendees ? parseInt(form.max_attendees) : null,
      is_public: form.is_public,
      status: status,
    }).eq('id', id);

    setSaving(false);
    if (error) { alert('Error: ' + error.message); }
    else {
      alert(status === 'published' ? 'Event published! 🚀' : 'Changes saved!');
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
        <Text style={styles.title}>Edit Event</Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.label}>Event Title *</Text>
        <TextInput style={styles.input} value={form.title} onChangeText={v => update('title', v)} />

        <Text style={styles.label}>Category</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
          {CATEGORIES.map(cat => (
            <TouchableOpacity
              key={cat}
              style={[styles.categoryChip, form.category === cat && styles.categoryChipActive]}
              onPress={() => update('category', cat)}
            >
              <Text style={[styles.categoryChipText, form.category === cat && styles.categoryChipTextActive]}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.label}>Description</Text>
        <TextInput style={[styles.input, styles.textarea]} value={form.description} onChangeText={v => update('description', v)} multiline numberOfLines={4} />

        <Text style={styles.label}>Location</Text>
        <TextInput style={styles.input} value={form.location} onChangeText={v => update('location', v)} />

        <Text style={styles.label}>Start Date & Time</Text>
        <TextInput style={styles.input} placeholder="YYYY-MM-DD HH:MM" value={form.start_date} onChangeText={v => update('start_date', v)} />

        <Text style={styles.label}>End Date & Time</Text>
        <TextInput style={styles.input} placeholder="YYYY-MM-DD HH:MM" value={form.end_date} onChangeText={v => update('end_date', v)} />

        <Text style={styles.label}>Max Attendees</Text>
        <TextInput style={styles.input} placeholder="Leave empty for unlimited" value={form.max_attendees} onChangeText={v => update('max_attendees', v)} keyboardType="numeric" />

        <Text style={styles.label}>Visibility</Text>
        <View style={styles.toggleRow}>
          <TouchableOpacity style={[styles.toggleOption, form.is_public && styles.toggleOptionActive]} onPress={() => update('is_public', true)}>
            <Text style={[styles.toggleText, form.is_public && styles.toggleTextActive]}>🌍 Public</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.toggleOption, !form.is_public && styles.toggleOptionActive]} onPress={() => update('is_public', false)}>
            <Text style={[styles.toggleText, !form.is_public && styles.toggleTextActive]}>🔒 Private</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.buttons}>
          <TouchableOpacity style={styles.draftButton} onPress={() => handleSave('draft')} disabled={saving}>
            <Text style={styles.draftButtonText}>Save Draft</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.publishButton} onPress={() => handleSave('published')} disabled={saving}>
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.publishButtonText}>Publish 🚀</Text>}
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f8ff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { backgroundColor: '#6C63FF', padding: 24, paddingTop: 60, flexDirection: 'row', alignItems: 'center' },
  backText: { color: '#fff', fontSize: 16, marginRight: 16 },
  title: { fontSize: 22, fontWeight: '800', color: '#fff' },
  form: { padding: 16 },
  label: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 6, marginTop: 8 },
  input: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 12, padding: 14, fontSize: 15, marginBottom: 8, backgroundColor: '#fff' },
  textarea: { height: 100, textAlignVertical: 'top' },
  categoryScroll: { marginBottom: 8 },
  categoryChip: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, marginRight: 8, backgroundColor: '#fff' },
  categoryChipActive: { backgroundColor: '#6C63FF', borderColor: '#6C63FF' },
  categoryChipText: { color: '#666', fontSize: 13 },
  categoryChipTextActive: { color: '#fff', fontWeight: '600' },
  toggleRow: { flexDirection: 'row', gap: 12, marginBottom: 8 },
  toggleOption: { flex: 1, borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 12, padding: 14, alignItems: 'center', backgroundColor: '#fff' },
  toggleOptionActive: { backgroundColor: '#6C63FF', borderColor: '#6C63FF' },
  toggleText: { fontSize: 15, color: '#666', fontWeight: '600' },
  toggleTextActive: { color: '#fff' },
  buttons: { flexDirection: 'row', gap: 12, marginTop: 24, marginBottom: 40 },
  draftButton: { flex: 1, borderWidth: 1, borderColor: '#6C63FF', borderRadius: 12, padding: 16, alignItems: 'center' },
  draftButtonText: { color: '#6C63FF', fontWeight: '700', fontSize: 15 },
  publishButton: { flex: 1, backgroundColor: '#6C63FF', borderRadius: 12, padding: 16, alignItems: 'center' },
  publishButtonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});