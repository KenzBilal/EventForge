import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, ActivityIndicator
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../lib/supabase';

export default function Export() {
  const { eventId } = useLocalSearchParams();
  const router = useRouter();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(null);
  const [stats, setStats] = useState({ registrations: 0, volunteers: 0, waitlist: 0 });

  useEffect(() => { fetchData(); }, [eventId]);

  async function fetchData() {
    const { data: eventData } = await supabase
      .from('events').select('*').eq('id', eventId).single();
    setEvent(eventData);

    const { count: regCount } = await supabase
      .from('registrations').select('*', { count: 'exact', head: true }).eq('event_id', eventId);

    const { count: volCount } = await supabase
      .from('volunteer_applications').select('*', { count: 'exact', head: true }).eq('event_id', eventId);

    const { count: wlCount } = await supabase
      .from('waitlist').select('*', { count: 'exact', head: true }).eq('event_id', eventId);

    setStats({ registrations: regCount || 0, volunteers: volCount || 0, waitlist: wlCount || 0 });
    setLoading(false);
  }

  function convertToCSV(data, headers) {
    const headerRow = headers.join(',');
    const rows = data.map(row =>
      headers.map(h => {
        const val = row[h] ?? '';
        return `"${String(val).replace(/"/g, '""')}"`;
      }).join(',')
    );
    return [headerRow, ...rows].join('\n');
  }

  function downloadCSV(csv, filename) {
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function exportRegistrations() {
    setExporting('registrations');
    const { data } = await supabase
      .from('registrations')
      .select('id, role, status, qr_code, registered_at, profiles(full_name, email, phone, organization)')
      .eq('event_id', eventId);

    const flat = (data || []).map(r => ({
      id: r.id,
      full_name: r.profiles?.full_name || '',
      email: r.profiles?.email || '',
      phone: r.profiles?.phone || '',
      organization: r.profiles?.organization || '',
      role: r.role,
      status: r.status,
      qr_code: r.qr_code,
      registered_at: r.registered_at,
    }));

    const csv = convertToCSV(flat, ['id', 'full_name', 'email', 'phone', 'organization', 'role', 'status', 'qr_code', 'registered_at']);
    downloadCSV(csv, `${event.title}-registrations.csv`);
    setExporting(null);
    alert('Registrations exported! ✅');
  }

  async function exportVolunteers() {
    setExporting('volunteers');
    const { data } = await supabase
      .from('volunteer_applications')
      .select('id, status, message, organizer_notes, applied_at, reviewed_at, profiles(full_name, email, phone), volunteer_roles(title)')
      .eq('event_id', eventId);

    const flat = (data || []).map(a => ({
      id: a.id,
      full_name: a.profiles?.full_name || '',
      email: a.profiles?.email || '',
      phone: a.profiles?.phone || '',
      role: a.volunteer_roles?.title || '',
      status: a.status,
      message: a.message || '',
      organizer_notes: a.organizer_notes || '',
      applied_at: a.applied_at,
      reviewed_at: a.reviewed_at || '',
    }));

    const csv = convertToCSV(flat, ['id', 'full_name', 'email', 'phone', 'role', 'status', 'message', 'organizer_notes', 'applied_at', 'reviewed_at']);
    downloadCSV(csv, `${event.title}-volunteers.csv`);
    setExporting(null);
    alert('Volunteers exported! ✅');
  }

  async function exportWaitlist() {
    setExporting('waitlist');
    const { data } = await supabase
      .from('waitlist')
      .select('id, joined_at, profiles(full_name, email, phone)')
      .eq('event_id', eventId);

    const flat = (data || []).map(w => ({
      id: w.id,
      full_name: w.profiles?.full_name || '',
      email: w.profiles?.email || '',
      phone: w.profiles?.phone || '',
      joined_at: w.joined_at,
    }));

    const csv = convertToCSV(flat, ['id', 'full_name', 'email', 'phone', 'joined_at']);
    downloadCSV(csv, `${event.title}-waitlist.csv`);
    setExporting(null);
    alert('Waitlist exported! ✅');
  }

  if (loading) return <View style={styles.centered}><ActivityIndicator size="large" color="#6C63FF" /></View>;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Export Data</Text>
        <Text style={styles.eventName} numberOfLines={1}>{event?.title}</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.subtitle}>Download your event data as CSV files for reporting and backup.</Text>

        {/* Registrations Export */}
        <View style={styles.exportCard}>
          <View style={styles.exportCardTop}>
            <Text style={styles.exportEmoji}>🎟</Text>
            <View style={styles.exportInfo}>
              <Text style={styles.exportTitle}>Registrations</Text>
              <Text style={styles.exportDesc}>Name, email, phone, role, status, QR code</Text>
              <Text style={styles.exportCount}>{stats.registrations} records</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.exportButton}
            onPress={exportRegistrations}
            disabled={exporting === 'registrations'}
          >
            {exporting === 'registrations'
              ? <ActivityIndicator color="#fff" size="small" />
              : <Text style={styles.exportButtonText}>Download CSV ↓</Text>
            }
          </TouchableOpacity>
        </View>

        {/* Volunteers Export */}
        <View style={styles.exportCard}>
          <View style={styles.exportCardTop}>
            <Text style={styles.exportEmoji}>🙋</Text>
            <View style={styles.exportInfo}>
              <Text style={styles.exportTitle}>Volunteer Applications</Text>
              <Text style={styles.exportDesc}>Name, email, role applied, status, message</Text>
              <Text style={styles.exportCount}>{stats.volunteers} records</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.exportButton}
            onPress={exportVolunteers}
            disabled={exporting === 'volunteers'}
          >
            {exporting === 'volunteers'
              ? <ActivityIndicator color="#fff" size="small" />
              : <Text style={styles.exportButtonText}>Download CSV ↓</Text>
            }
          </TouchableOpacity>
        </View>

        {/* Waitlist Export */}
        <View style={styles.exportCard}>
          <View style={styles.exportCardTop}>
            <Text style={styles.exportEmoji}>⏳</Text>
            <View style={styles.exportInfo}>
              <Text style={styles.exportTitle}>Waitlist</Text>
              <Text style={styles.exportDesc}>Name, email, phone, joined date</Text>
              <Text style={styles.exportCount}>{stats.waitlist} records</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.exportButton}
            onPress={exportWaitlist}
            disabled={exporting === 'waitlist'}
          >
            {exporting === 'waitlist'
              ? <ActivityIndicator color="#fff" size="small" />
              : <Text style={styles.exportButtonText}>Download CSV ↓</Text>
            }
          </TouchableOpacity>
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoText}>💡 CSV files can be opened in Excel, Google Sheets, or any spreadsheet app.</Text>
        </View>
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
  subtitle: { fontSize: 14, color: '#666', marginBottom: 20, lineHeight: 20 },
  exportCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16,
    marginBottom: 12, shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  exportCardTop: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  exportEmoji: { fontSize: 32, marginRight: 12 },
  exportInfo: { flex: 1 },
  exportTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 4 },
  exportDesc: { fontSize: 13, color: '#666', marginBottom: 4 },
  exportCount: { fontSize: 13, color: '#6C63FF', fontWeight: '600' },
  exportButton: {
    backgroundColor: '#6C63FF', borderRadius: 10,
    padding: 12, alignItems: 'center'
  },
  exportButtonText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  infoBox: {
    backgroundColor: '#6C63FF10', borderRadius: 12,
    padding: 16, marginTop: 8, marginBottom: 32
  },
  infoText: { fontSize: 13, color: '#6C63FF', lineHeight: 20 },
});