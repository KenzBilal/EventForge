import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, TextInput, ActivityIndicator
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../../lib/supabase';

const FIELD_TYPES = [
  { type: 'text', label: '📝 Short Text', icon: '📝' },
  { type: 'textarea', label: '📄 Long Text', icon: '📄' },
  { type: 'email', label: '📧 Email', icon: '📧' },
  { type: 'phone', label: '📱 Phone', icon: '📱' },
  { type: 'number', label: '🔢 Number', icon: '🔢' },
  { type: 'dropdown', label: '📋 Dropdown', icon: '📋' },
  { type: 'checkbox', label: '☑️ Checkbox', icon: '☑️' },
  { type: 'date', label: '📅 Date', icon: '📅' },
];

export default function FormBuilder() {
  const { eventId } = useLocalSearchParams();
  const router = useRouter();
  const [event, setEvent] = useState(null);
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAddField, setShowAddField] = useState(false);
  const [newField, setNewField] = useState({ label: '', field_type: 'text', is_required: false, options: '' });

  useEffect(() => { fetchData(); }, [eventId]);

  async function fetchData() {
    const { data: eventData } = await supabase
      .from('events').select('*').eq('id', eventId).single();
    setEvent(eventData);

    const { data: fieldsData } = await supabase
      .from('form_fields')
      .select('*')
      .eq('event_id', eventId)
      .order('order_index', { ascending: true });

    setFields(fieldsData || []);
    setLoading(false);
  }

  async function handleAddField() {
    if (!newField.label) { alert('Field label is required'); return; }

    const { error } = await supabase.from('form_fields').insert({
      event_id: eventId,
      label: newField.label,
      field_type: newField.field_type,
      is_required: newField.is_required,
      options: newField.options ? newField.options.split(',').map(o => o.trim()) : null,
      order_index: fields.length,
      role: 'attendee',
    });

    if (error) { alert('Error: ' + error.message); return; }
    setNewField({ label: '', field_type: 'text', is_required: false, options: '' });
    setShowAddField(false);
    fetchData();
  }

  async function handleDeleteField(fieldId) {
    const confirm = window.confirm('Delete this field?');
    if (!confirm) return;
    await supabase.from('form_fields').delete().eq('id', fieldId);
    fetchData();
  }

  async function toggleRequired(field) {
    await supabase.from('form_fields')
      .update({ is_required: !field.is_required })
      .eq('id', field.id);
    fetchData();
  }

  if (loading) return <View style={styles.centered}><ActivityIndicator size="large" color="#6C63FF" /></View>;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Form Builder</Text>
        <Text style={styles.eventName} numberOfLines={1}>{event?.title}</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            📋 These fields will appear in your registration form. Name and email are always collected automatically.
          </Text>
        </View>

        {/* Add Field Button */}
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowAddField(!showAddField)}
        >
          <Text style={styles.addButtonText}>
            {showAddField ? '✕ Cancel' : '+ Add Field'}
          </Text>
        </TouchableOpacity>

        {/* Add Field Form */}
        {showAddField && (
          <View style={styles.addFieldForm}>
            <Text style={styles.formTitle}>New Field</Text>

            <Text style={styles.label}>Field Label *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. T-Shirt Size, Company Name, Years of Experience"
              value={newField.label}
              onChangeText={v => setNewField(p => ({ ...p, label: v }))}
            />

            <Text style={styles.label}>Field Type</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeScroll}>
              {FIELD_TYPES.map(ft => (
                <TouchableOpacity
                  key={ft.type}
                  style={[styles.typeChip, newField.field_type === ft.type && styles.typeChipActive]}
                  onPress={() => setNewField(p => ({ ...p, field_type: ft.type }))}
                >
                  <Text style={[styles.typeChipText, newField.field_type === ft.type && styles.typeChipTextActive]}>
                    {ft.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {newField.field_type === 'dropdown' && (
              <>
                <Text style={styles.label}>Options (comma separated)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Small, Medium, Large, XL"
                  value={newField.options}
                  onChangeText={v => setNewField(p => ({ ...p, options: v }))}
                />
              </>
            )}

            <TouchableOpacity
              style={styles.requiredToggle}
              onPress={() => setNewField(p => ({ ...p, is_required: !p.is_required }))}
            >
              <View style={[styles.checkbox, newField.is_required && styles.checkboxActive]}>
                {newField.is_required && <Text style={styles.checkmark}>✓</Text>}
              </View>
              <Text style={styles.requiredLabel}>Required field</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.saveButton} onPress={handleAddField}>
              <Text style={styles.saveButtonText}>Add Field</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Fields List */}
        <Text style={styles.sectionTitle}>Form Fields ({fields.length})</Text>

        {fields.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>📋</Text>
            <Text style={styles.emptyText}>No custom fields yet</Text>
            <Text style={styles.emptySubtext}>Add fields to collect more info from attendees</Text>
          </View>
        ) : (
          fields.map((field, index) => (
            <View key={field.id} style={styles.fieldCard}>
              <View style={styles.fieldCardTop}>
                <View style={styles.fieldIndex}>
                  <Text style={styles.fieldIndexText}>{index + 1}</Text>
                </View>
                <View style={styles.fieldInfo}>
                  <Text style={styles.fieldLabel}>{field.label}</Text>
                  <View style={styles.fieldMeta}>
                    <Text style={styles.fieldType}>
                      {FIELD_TYPES.find(f => f.type === field.field_type)?.icon} {field.field_type}
                    </Text>
                    {field.is_required && (
                      <Text style={styles.requiredBadge}>Required</Text>
                    )}
                  </View>
                  {field.options && (
                    <Text style={styles.fieldOptions}>
                      Options: {Array.isArray(field.options) ? field.options.join(', ') : field.options}
                    </Text>
                  )}
                </View>
                <View style={styles.fieldActions}>
                  <TouchableOpacity onPress={() => toggleRequired(field)} style={styles.fieldActionBtn}>
                    <Text style={styles.fieldActionText}>{field.is_required ? '★' : '☆'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDeleteField(field.id)} style={styles.fieldActionBtn}>
                    <Text style={styles.fieldActionText}>🗑</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))
        )}

        {fields.length > 0 && (
          <View style={styles.previewBox}>
            <Text style={styles.previewTitle}>✅ Form is ready!</Text>
            <Text style={styles.previewText}>
              Attendees will see {fields.length} custom field{fields.length !== 1 ? 's' : ''} when registering.
            </Text>
            <TouchableOpacity
              style={styles.previewButton}
              onPress={() => router.push(`/form/fill/${eventId}`)}
            >
              <Text style={styles.previewButtonText}>Preview Form →</Text>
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
  title: { fontSize: 26, fontWeight: '800', color: '#fff' },
  eventName: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  content: { padding: 16 },
  infoBox: { backgroundColor: '#6C63FF10', borderRadius: 12, padding: 14, marginBottom: 16 },
  infoText: { fontSize: 13, color: '#6C63FF', lineHeight: 20 },
  addButton: { backgroundColor: '#6C63FF', borderRadius: 12, padding: 14, alignItems: 'center', marginBottom: 16 },
  addButtonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  addFieldForm: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  formTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', color: '#555', marginBottom: 6, marginTop: 4 },
  input: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 10, padding: 12, fontSize: 14, marginBottom: 8, backgroundColor: '#fafafa' },
  typeScroll: { marginBottom: 12 },
  typeChip: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, marginRight: 8, backgroundColor: '#fff' },
  typeChipActive: { backgroundColor: '#6C63FF', borderColor: '#6C63FF' },
  typeChipText: { color: '#666', fontSize: 13 },
  typeChipTextActive: { color: '#fff', fontWeight: '600' },
  requiredToggle: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#e0e0e0', marginRight: 10, justifyContent: 'center', alignItems: 'center' },
  checkboxActive: { backgroundColor: '#6C63FF', borderColor: '#6C63FF' },
  checkmark: { color: '#fff', fontSize: 13, fontWeight: '700' },
  requiredLabel: { fontSize: 14, color: '#333' },
  saveButton: { backgroundColor: '#6C63FF', borderRadius: 10, padding: 14, alignItems: 'center' },
  saveButtonText: { color: '#fff', fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 12 },
  emptyState: { alignItems: 'center', padding: 32 },
  emptyEmoji: { fontSize: 40, marginBottom: 12 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#333' },
  emptySubtext: { fontSize: 13, color: '#999', marginTop: 6, textAlign: 'center' },
  fieldCard: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  fieldCardTop: { flexDirection: 'row', alignItems: 'flex-start' },
  fieldIndex: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#6C63FF20', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  fieldIndexText: { fontSize: 13, fontWeight: '700', color: '#6C63FF' },
  fieldInfo: { flex: 1 },
  fieldLabel: { fontSize: 15, fontWeight: '600', color: '#333', marginBottom: 4 },
  fieldMeta: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  fieldType: { fontSize: 12, color: '#999' },
  requiredBadge: { fontSize: 11, color: '#ef4444', backgroundColor: '#ef444415', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  fieldOptions: { fontSize: 12, color: '#999', marginTop: 4 },
  fieldActions: { flexDirection: 'row', gap: 4 },
  fieldActionBtn: { padding: 6 },
  fieldActionText: { fontSize: 18 },
  previewBox: { backgroundColor: '#22c55e10', borderRadius: 12, padding: 16, marginTop: 8, marginBottom: 32 },
  previewTitle: { fontSize: 15, fontWeight: '700', color: '#22c55e', marginBottom: 4 },
  previewText: { fontSize: 13, color: '#555', marginBottom: 12 },
  previewButton: { backgroundColor: '#22c55e', borderRadius: 10, padding: 12, alignItems: 'center' },
  previewButtonText: { color: '#fff', fontWeight: '700' },
});