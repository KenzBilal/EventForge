import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, TextInput, ActivityIndicator
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../../lib/supabase';

export default function FillForm() {
  const { eventId } = useLocalSearchParams();
  const router = useRouter();
  const [event, setEvent] = useState(null);
  const [fields, setFields] = useState([]);
  const [responses, setResponses] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { fetchData(); }, [eventId]);

  async function fetchData() {
    const { data: eventData } = await supabase
      .from('events').select('*').eq('id', eventId).single();

    const { data: fieldsData } = await supabase
      .from('form_fields')
      .select('*')
      .eq('event_id', eventId)
      .order('order_index', { ascending: true });

    setEvent(eventData);
    setFields(fieldsData || []);
    setLoading(false);
  }

  function updateResponse(fieldId, value) {
    setResponses(prev => ({ ...prev, [fieldId]: value }));
  }

  async function handleSubmit() {
    // Validate required fields
    const missing = fields.filter(f => f.is_required && !responses[f.id]?.trim());
    if (missing.length > 0) {
      alert(`Please fill in required fields: ${missing.map(f => f.label).join(', ')}`);
      return;
    }

    setSubmitting(true);
    const { data: { user } } = await supabase.auth.getUser();

    // Register for event first
    const qr_code = `${eventId}-${user.id}-${Date.now()}`;
    const { data: reg, error: regError } = await supabase
      .from('registrations')
      .insert({
        event_id: eventId,
        user_id: user.id,
        role: 'attendee',
        status: 'confirmed',
        qr_code,
      })
      .select()
      .single();

    if (regError) {
      if (regError.code === '23505') {
        alert('You are already registered for this event.');
      } else {
        alert('Error: ' + regError.message);
      }
      setSubmitting(false);
      return;
    }

    // Save form responses
    const { error: formError } = await supabase.from('form_responses').insert({
      registration_id: reg.id,
      event_id: eventId,
      user_id: user.id,
      responses,
    });

    setSubmitting(false);

    if (formError) {
      alert('Error saving responses: ' + formError.message);
    } else {
      const view = window.confirm('Registered! 🎉 View your ticket now?');
      if (view) router.push(`/ticket/${reg.id}`);
      else router.back();
    }
  }

  function renderField(field) {
    const value = responses[field.id] || '';

    switch (field.field_type) {
      case 'textarea':
        return (
          <TextInput
            style={[styles.input, styles.textarea]}
            value={value}
            onChangeText={v => updateResponse(field.id, v)}
            multiline
            numberOfLines={4}
            placeholder={`Enter ${field.label.toLowerCase()}...`}
          />
        );
      case 'dropdown':
        const options = Array.isArray(field.options) ? field.options : [];
        return (
          <View style={styles.dropdownContainer}>
            {options.map(opt => (
              <TouchableOpacity
                key={opt}
                style={[styles.dropdownOption, value === opt && styles.dropdownOptionActive]}
                onPress={() => updateResponse(field.id, opt)}
              >
                <Text style={[styles.dropdownOptionText, value === opt && styles.dropdownOptionTextActive]}>
                  {opt}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        );
      case 'checkbox':
        return (
          <TouchableOpacity
            style={styles.checkboxRow}
            onPress={() => updateResponse(field.id, value === 'true' ? '' : 'true')}
          >
            <View style={[styles.checkbox, value === 'true' && styles.checkboxActive]}>
              {value === 'true' && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <Text style={styles.checkboxLabel}>Yes</Text>
          </TouchableOpacity>
        );
      case 'email':
        return (
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={v => updateResponse(field.id, v)}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="your@email.com"
          />
        );
      case 'phone':
        return (
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={v => updateResponse(field.id, v)}
            keyboardType="phone-pad"
            placeholder="+1234567890"
          />
        );
      case 'number':
        return (
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={v => updateResponse(field.id, v)}
            keyboardType="numeric"
            placeholder="0"
          />
        );
      default:
        return (
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={v => updateResponse(field.id, v)}
            placeholder={`Enter ${field.label.toLowerCase()}...`}
          />
        );
    }
  }

  if (loading) return <View style={styles.centered}><ActivityIndicator size="large" color="#6C63FF" /></View>;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Registration Form</Text>
        <Text style={styles.eventName} numberOfLines={1}>{event?.title}</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>📋 Please fill in all required fields marked with *</Text>
        </View>

        {fields.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>📋</Text>
            <Text style={styles.emptyText}>No custom fields</Text>
            <Text style={styles.emptySubtext}>This event has no additional form fields</Text>
          </View>
        ) : (
          fields.map(field => (
            <View key={field.id} style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>
                {field.label}
                {field.is_required && <Text style={styles.required}> *</Text>}
              </Text>
              {renderField(field)}
            </View>
          ))
        )}

        <TouchableOpacity
          style={styles.submitButton}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.submitButtonText}>Submit & Register 🎟</Text>
          }
        </TouchableOpacity>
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
  infoBox: { backgroundColor: '#6C63FF10', borderRadius: 12, padding: 14, marginBottom: 16 },
  infoText: { fontSize: 13, color: '#6C63FF' },
  fieldContainer: { marginBottom: 16 },
  fieldLabel: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 },
  required: { color: '#ef4444' },
  input: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 12, padding: 14, fontSize: 15, backgroundColor: '#fff' },
  textarea: { height: 100, textAlignVertical: 'top' },
  dropdownContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dropdownOption: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#fff' },
  dropdownOptionActive: { backgroundColor: '#6C63FF', borderColor: '#6C63FF' },
  dropdownOptionText: { color: '#666', fontSize: 14 },
  dropdownOptionTextActive: { color: '#fff', fontWeight: '600' },
  checkboxRow: { flexDirection: 'row', alignItems: 'center' },
  checkbox: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: '#e0e0e0', marginRight: 10, justifyContent: 'center', alignItems: 'center' },
  checkboxActive: { backgroundColor: '#6C63FF', borderColor: '#6C63FF' },
  checkmark: { color: '#fff', fontSize: 14, fontWeight: '700' },
  checkboxLabel: { fontSize: 15, color: '#333' },
  emptyState: { alignItems: 'center', padding: 32 },
  emptyEmoji: { fontSize: 40, marginBottom: 12 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#333' },
  emptySubtext: { fontSize: 13, color: '#999', marginTop: 6 },
  submitButton: { backgroundColor: '#6C63FF', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 8, marginBottom: 40 },
  submitButtonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});