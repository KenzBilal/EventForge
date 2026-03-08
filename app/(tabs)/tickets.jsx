import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, RefreshControl, ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';

export default function Tickets() {
  const [tickets, setTickets] = useState([]);
  const [waitlists, setWaitlists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('tickets');
  const router = useRouter();

  useEffect(() => {
    fetchTickets();
  }, []);

  async function fetchTickets() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: regs } = await supabase
      .from('registrations')
      .select('*, events(*)')
      .eq('user_id', user.id)
      .order('registered_at', { ascending: false });

    const { data: wl } = await supabase
      .from('waitlist')
      .select('*, events(*)')
      .eq('user_id', user.id)
      .order('joined_at', { ascending: false });

    setTickets(regs || []);
    setWaitlists(wl || []);
    setLoading(false);
    setRefreshing(false);
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#6C63FF" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchTickets(); }} />}
    >
      <View style={styles.header}>
        <Text style={styles.title}>My Tickets</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'tickets' && styles.tabActive]}
          onPress={() => setActiveTab('tickets')}
        >
          <Text style={[styles.tabText, activeTab === 'tickets' && styles.tabTextActive]}>
            Tickets ({tickets.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'waitlist' && styles.tabActive]}
          onPress={() => setActiveTab('waitlist')}
        >
          <Text style={[styles.tabText, activeTab === 'waitlist' && styles.tabTextActive]}>
            Waitlist ({waitlists.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tickets Tab */}
      {activeTab === 'tickets' && (
        <View style={styles.content}>
          {tickets.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>🎟</Text>
              <Text style={styles.emptyText}>No tickets yet</Text>
              <Text style={styles.emptySubtext}>Register for an event to get your ticket!</Text>
              <TouchableOpacity
                style={styles.browseButton}
                onPress={() => router.push('/(tabs)/home')}
              >
                <Text style={styles.browseButtonText}>Browse Events</Text>
              </TouchableOpacity>
            </View>
          ) : (
            tickets.map(ticket => (
              <TouchableOpacity
                key={ticket.id}
                style={styles.ticketCard}
                onPress={() => router.push(`/ticket/${ticket.id}`)}
              >
                <View style={styles.ticketLeft}>
                  <Text style={styles.ticketCategory}>
                    {ticket.events?.category || 'Event'}
                  </Text>
                  <Text style={styles.ticketTitle} numberOfLines={1}>
                    {ticket.events?.title}
                  </Text>
                  <Text style={styles.ticketDate}>
                    📅 {ticket.events?.start_date
                      ? new Date(ticket.events.start_date).toDateString()
                      : 'TBA'}
                  </Text>
                  <Text style={styles.ticketLocation} numberOfLines={1}>
                    📍 {ticket.events?.location || 'TBA'}
                  </Text>
                </View>
                <View style={styles.ticketRight}>
                  <View style={[
                    styles.statusBadge,
                    { backgroundColor: ticket.status === 'confirmed' ? '#22c55e20' : '#f59e0b20' }
                  ]}>
                    <Text style={[
                      styles.statusText,
                      { color: ticket.status === 'confirmed' ? '#22c55e' : '#f59e0b' }
                    ]}>
                      {ticket.status}
                    </Text>
                  </View>
                  <Text style={styles.viewTicket}>View QR →</Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      )}

      {/* Waitlist Tab */}
      {activeTab === 'waitlist' && (
        <View style={styles.content}>
          {waitlists.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>⏳</Text>
              <Text style={styles.emptyText}>Not on any waitlist</Text>
            </View>
          ) : (
            waitlists.map(entry => (
              <View key={entry.id} style={styles.waitlistCard}>
                <View style={styles.waitlistBadge}>
                  <Text style={styles.waitlistBadgeText}>⏳ Waitlist</Text>
                </View>
                <Text style={styles.ticketTitle} numberOfLines={1}>
                  {entry.events?.title}
                </Text>
                <Text style={styles.ticketDate}>
                  📅 {entry.events?.start_date
                    ? new Date(entry.events.start_date).toDateString()
                    : 'TBA'}
                </Text>
                <Text style={styles.ticketLocation}>
                  📍 {entry.events?.location || 'TBA'}
                </Text>
                <Text style={styles.waitlistJoined}>
                  Joined waitlist: {new Date(entry.joined_at).toDateString()}
                </Text>
              </View>
            ))
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f8ff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    backgroundColor: '#6C63FF', padding: 24,
    paddingTop: 60,
  },
  title: { fontSize: 24, fontWeight: '800', color: '#fff' },
  tabs: {
    flexDirection: 'row', backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#f0f0f0'
  },
  tab: { flex: 1, padding: 16, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: '#6C63FF' },
  tabText: { color: '#999', fontWeight: '600' },
  tabTextActive: { color: '#6C63FF' },
  content: { padding: 16 },
  emptyState: { alignItems: 'center', padding: 48 },
  emptyEmoji: { fontSize: 48, marginBottom: 16 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#333' },
  emptySubtext: { fontSize: 14, color: '#999', marginTop: 8, marginBottom: 24 },
  browseButton: {
    backgroundColor: '#6C63FF', borderRadius: 12,
    paddingHorizontal: 32, paddingVertical: 14
  },
  browseButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  ticketCard: {
    backgroundColor: '#fff', borderRadius: 12,
    padding: 16, marginBottom: 12, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  ticketLeft: { flex: 1, marginRight: 12 },
  ticketRight: { alignItems: 'flex-end', gap: 8 },
  ticketCategory: { fontSize: 12, color: '#6C63FF', fontWeight: '600', marginBottom: 4 },
  ticketTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 6 },
  ticketDate: { fontSize: 13, color: '#666', marginBottom: 2 },
  ticketLocation: { fontSize: 13, color: '#666' },
  statusBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  statusText: { fontSize: 12, fontWeight: '600' },
  viewTicket: { fontSize: 12, color: '#6C63FF', fontWeight: '600' },
  waitlistCard: {
    backgroundColor: '#fff', borderRadius: 12,
    padding: 16, marginBottom: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  waitlistBadge: {
    backgroundColor: '#f59e0b20', borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 4,
    alignSelf: 'flex-start', marginBottom: 8
  },
  waitlistBadgeText: { color: '#f59e0b', fontSize: 12, fontWeight: '600' },
  waitlistJoined: { fontSize: 12, color: '#999', marginTop: 8 },
});