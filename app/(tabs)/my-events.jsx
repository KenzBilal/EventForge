import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, RefreshControl
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';

export default function MyEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetchMyEvents();
  }, []);

  async function fetchMyEvents() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase
      .from('events')
      .select('*')
      .eq('organizer_id', user.id)
      .order('created_at', { ascending: false });

    if (!error) setEvents(data || []);
    setLoading(false);
    setRefreshing(false);
  }

  function getStatusColor(status) {
    switch (status) {
      case 'published': return '#22c55e';
      case 'draft': return '#f59e0b';
      case 'cancelled': return '#ef4444';
      default: return '#999';
    }
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchMyEvents(); }} />}
    >
      <View style={styles.header}>
        <Text style={styles.title}>My Events</Text>
        <TouchableOpacity
          style={styles.createButton}
          onPress={() => router.push('/create-event')}
        >
          <Text style={styles.createButtonText}>+ New</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <Text style={styles.emptyText}>Loading...</Text>
      ) : events.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>📅</Text>
          <Text style={styles.emptyText}>No events yet</Text>
          <Text style={styles.emptySubtext}>Create your first event!</Text>
          <TouchableOpacity
            style={styles.bigCreateButton}
            onPress={() => router.push('/create-event')}
          >
            <Text style={styles.bigCreateButtonText}>Create Event</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.list}>
          {events.map(event => (
            <TouchableOpacity
              key={event.id}
              style={styles.eventCard}
              onPress={() => router.push(`/event/${event.id}`)}
            >
              <View style={styles.eventCardInner}>
                <View style={styles.eventCardTop}>
                  <Text style={styles.eventTitle} numberOfLines={1}>{event.title}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(event.status) + '20' }]}>
                    <Text style={[styles.statusText, { color: getStatusColor(event.status) }]}>
                      {event.status}
                    </Text>
                  </View>
                </View>
                <Text style={styles.eventLocation}>📍 {event.location || 'TBA'}</Text>
                <Text style={styles.eventDate}>
                  📅 {event.start_date ? new Date(event.start_date).toDateString() : 'TBA'}
                </Text>
                <View style={styles.eventCardFooter}>
                  <Text style={styles.footerText}>
                    👥 {event.max_attendees ? `Max ${event.max_attendees}` : 'Unlimited'}
                  </Text>
                  <Text style={styles.manageText}>Manage →</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f8ff' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', padding: 24, paddingTop: 60,
    backgroundColor: '#6C63FF'
  },
  title: { fontSize: 24, fontWeight: '800', color: '#fff' },
  createButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8
  },
  createButtonText: { color: '#fff', fontWeight: '700' },
  list: { padding: 16 },
  eventCard: {
    marginBottom: 12, backgroundColor: '#fff',
    borderRadius: 12, shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08, shadowRadius: 8, elevation: 3,
  },
  eventCardInner: { padding: 16 },
  eventCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  eventTitle: { fontSize: 16, fontWeight: '700', color: '#333', flex: 1, marginRight: 8 },
  statusBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  statusText: { fontSize: 12, fontWeight: '600' },
  eventLocation: { fontSize: 14, color: '#666', marginBottom: 4 },
  eventDate: { fontSize: 14, color: '#666', marginBottom: 12 },
  eventCardFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  footerText: { fontSize: 13, color: '#999' },
  manageText: { fontSize: 13, color: '#6C63FF', fontWeight: '600' },
  emptyState: { alignItems: 'center', padding: 48 },
  emptyEmoji: { fontSize: 48, marginBottom: 16 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#333' },
  emptySubtext: { fontSize: 14, color: '#999', marginTop: 8, marginBottom: 24 },
  bigCreateButton: {
    backgroundColor: '#6C63FF', borderRadius: 12,
    paddingHorizontal: 32, paddingVertical: 14
  },
  bigCreateButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});