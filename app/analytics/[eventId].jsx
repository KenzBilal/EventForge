import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, ActivityIndicator
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../lib/supabase';

export default function Analytics() {
  const { eventId } = useLocalSearchParams();
  const router = useRouter();
  const [event, setEvent] = useState(null);
  const [stats, setStats] = useState({
    totalRegistrations: 0,
    confirmed: 0,
    pending: 0,
    waitlist: 0,
    volunteers: 0,
    volunteersPending: 0,
    volunteersApproved: 0,
    dailyRegistrations: [],
    roleBreakdown: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchAnalytics(); }, [eventId]);

  async function fetchAnalytics() {
    const { data: eventData } = await supabase
      .from('events').select('*').eq('id', eventId).single();
    setEvent(eventData);

    const { data: regs } = await supabase
      .from('registrations').select('*').eq('event_id', eventId);

    const { data: wl } = await supabase
      .from('waitlist').select('*').eq('event_id', eventId);

    const { data: apps } = await supabase
      .from('volunteer_applications').select('*').eq('event_id', eventId);

    const { data: roles } = await supabase
      .from('volunteer_roles').select('*').eq('event_id', eventId);

    // Daily registrations
    const dailyMap = {};
    (regs || []).forEach(reg => {
      const day = new Date(reg.registered_at).toLocaleDateString();
      dailyMap[day] = (dailyMap[day] || 0) + 1;
    });
    const dailyRegistrations = Object.entries(dailyMap).map(([date, count]) => ({ date, count }));

    setStats({
      totalRegistrations: regs?.length || 0,
      confirmed: regs?.filter(r => r.status === 'confirmed').length || 0,
      pending: regs?.filter(r => r.status === 'pending').length || 0,
      waitlist: wl?.length || 0,
      volunteers: apps?.length || 0,
      volunteersPending: apps?.filter(a => a.status === 'pending').length || 0,
      volunteersApproved: apps?.filter(a => a.status === 'approved').length || 0,
      dailyRegistrations,
      totalRoles: roles?.length || 0,
    });

    setLoading(false);
  }

  function StatCard({ emoji, label, value, color }) {
    return (
      <View style={[styles.statCard, { borderLeftColor: color || '#6C63FF' }]}>
        <Text style={styles.statEmoji}>{emoji}</Text>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    );
  }

  function ProgressBar({ label, value, total, color }) {
    const pct = total > 0 ? (value / total) * 100 : 0;
    return (
      <View style={styles.progressRow}>
        <View style={styles.progressLabelRow}>
          <Text style={styles.progressLabel}>{label}</Text>
          <Text style={styles.progressValue}>{value} / {total}</Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: color || '#6C63FF' }]} />
        </View>
      </View>
    );
  }

  if (loading) return <View style={styles.centered}><ActivityIndicator size="large" color="#6C63FF" /></View>;

  const capacityPct = event?.max_attendees
    ? Math.round((stats.confirmed / event.max_attendees) * 100)
    : null;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Analytics</Text>
        <Text style={styles.eventName} numberOfLines={1}>{event?.title}</Text>
      </View>

      <View style={styles.content}>

        {/* Capacity Banner */}
        {capacityPct !== null && (
          <View style={[styles.capacityBanner, { backgroundColor: capacityPct >= 90 ? '#ef444420' : capacityPct >= 70 ? '#f59e0b20' : '#22c55e20' }]}>
            <Text style={[styles.capacityText, { color: capacityPct >= 90 ? '#ef4444' : capacityPct >= 70 ? '#f59e0b' : '#22c55e' }]}>
              {capacityPct >= 90 ? '🔥 Almost Full!' : capacityPct >= 70 ? '⚡ Filling Up Fast' : '✅ Spots Available'}
            </Text>
            <Text style={styles.capacitySubtext}>{stats.confirmed} / {event.max_attendees} spots filled ({capacityPct}%)</Text>
            <View style={styles.capacityTrack}>
              <View style={[styles.capacityFill, {
                width: `${Math.min(capacityPct, 100)}%`,
                backgroundColor: capacityPct >= 90 ? '#ef4444' : capacityPct >= 70 ? '#f59e0b' : '#22c55e'
              }]} />
            </View>
          </View>
        )}

        {/* Registration Stats */}
        <Text style={styles.sectionTitle}>📊 Registrations</Text>
        <View style={styles.statsGrid}>
          <StatCard emoji="🎟" label="Total" value={stats.totalRegistrations} color="#6C63FF" />
          <StatCard emoji="✅" label="Confirmed" value={stats.confirmed} color="#22c55e" />
          <StatCard emoji="⏳" label="Waitlist" value={stats.waitlist} color="#f59e0b" />
          <StatCard emoji="❓" label="Pending" value={stats.pending} color="#999" />
        </View>

        {/* Registration Progress */}
        {event?.max_attendees && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Capacity</Text>
            <ProgressBar
              label="Registered"
              value={stats.confirmed}
              total={event.max_attendees}
              color="#6C63FF"
            />
            <ProgressBar
              label="Waitlist"
              value={stats.waitlist}
              total={event.max_attendees}
              color="#f59e0b"
            />
          </View>
        )}

        {/* Daily Registrations */}
        {stats.dailyRegistrations.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>📈 Daily Registrations</Text>
            {stats.dailyRegistrations.map((day, i) => (
              <View key={i} style={styles.dailyRow}>
                <Text style={styles.dailyDate}>{day.date}</Text>
                <View style={styles.dailyBarContainer}>
                  <View style={[styles.dailyBar, {
                    width: `${(day.count / Math.max(...stats.dailyRegistrations.map(d => d.count))) * 100}%`
                  }]} />
                </View>
                <Text style={styles.dailyCount}>{day.count}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Volunteer Stats */}
        <Text style={styles.sectionTitle}>🙋 Volunteers</Text>
        <View style={styles.statsGrid}>
          <StatCard emoji="📋" label="Applied" value={stats.volunteers} color="#6C63FF" />
          <StatCard emoji="✅" label="Approved" value={stats.volunteersApproved} color="#22c55e" />
          <StatCard emoji="⏳" label="Pending" value={stats.volunteersPending} color="#f59e0b" />
          <StatCard emoji="🎭" label="Roles" value={stats.totalRoles} color="#8b5cf6" />
        </View>

        {/* Volunteer Progress */}
        {stats.volunteers > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Application Status</Text>
            <ProgressBar
              label="Approved"
              value={stats.volunteersApproved}
              total={stats.volunteers}
              color="#22c55e"
            />
            <ProgressBar
              label="Pending Review"
              value={stats.volunteersPending}
              total={stats.volunteers}
              color="#f59e0b"
            />
            <ProgressBar
              label="Rejected"
              value={stats.volunteers - stats.volunteersApproved - stats.volunteersPending}
              total={stats.volunteers}
              color="#ef4444"
            />
          </View>
        )}

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>⚡ Quick Actions</Text>
        <View style={styles.actionsGrid}>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push(`/volunteer/${eventId}`)}
          >
            <Text style={styles.actionEmoji}>🙋</Text>
            <Text style={styles.actionText}>Manage Volunteers</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push(`/event/${eventId}`)}
          >
            <Text style={styles.actionEmoji}>👥</Text>
            <Text style={styles.actionText}>View Registrations</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push(`/event/edit/${eventId}`)}
          >
            <Text style={styles.actionEmoji}>✏️</Text>
            <Text style={styles.actionText}>Edit Event</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push(`/export/${eventId}`)}
          >
            <Text style={styles.actionEmoji}>📤</Text>
            <Text style={styles.actionText}>Export Data</Text>
          </TouchableOpacity>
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
  capacityBanner: { borderRadius: 12, padding: 16, marginBottom: 16 },
  capacityText: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  capacitySubtext: { fontSize: 13, color: '#666', marginBottom: 8 },
  capacityTrack: { height: 8, backgroundColor: 'rgba(0,0,0,0.1)', borderRadius: 4, overflow: 'hidden' },
  capacityFill: { height: '100%', borderRadius: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 12, marginTop: 8 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  statCard: {
    flex: 1, minWidth: '45%', backgroundColor: '#fff',
    borderRadius: 12, padding: 16, borderLeftWidth: 4,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  statEmoji: { fontSize: 24, marginBottom: 8 },
  statValue: { fontSize: 28, fontWeight: '800', color: '#333' },
  statLabel: { fontSize: 13, color: '#999', marginTop: 4 },
  card: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16,
    marginBottom: 16, shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#333', marginBottom: 16 },
  progressRow: { marginBottom: 12 },
  progressLabelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  progressLabel: { fontSize: 13, color: '#555' },
  progressValue: { fontSize: 13, color: '#999' },
  progressTrack: { height: 8, backgroundColor: '#f0f0f0', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  dailyRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  dailyDate: { fontSize: 12, color: '#999', width: 80 },
  dailyBarContainer: { flex: 1, height: 20, backgroundColor: '#f0f0f0', borderRadius: 4, overflow: 'hidden', marginHorizontal: 8 },
  dailyBar: { height: '100%', backgroundColor: '#6C63FF', borderRadius: 4 },
  dailyCount: { fontSize: 13, fontWeight: '700', color: '#333', width: 24, textAlign: 'right' },
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 32 },
  actionCard: {
    flex: 1, minWidth: '45%', backgroundColor: '#fff',
    borderRadius: 12, padding: 16, alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  actionEmoji: { fontSize: 28, marginBottom: 8 },
  actionText: { fontSize: 13, fontWeight: '600', color: '#333', textAlign: 'center' },
});