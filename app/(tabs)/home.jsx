import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, RefreshControl, TextInput
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';

const CATEGORIES = ['All', 'Conference', 'Workshop', 'Meetup', 'Hackathon', 'Social', 'Religious', 'Sports', 'Other'];

export default function Home() {
  const [events, setEvents] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const router = useRouter();

  useEffect(() => { fetchEvents(); }, []);

  useEffect(() => {
    let result = events;
    if (activeCategory !== 'All') {
      result = result.filter(e => e.category === activeCategory);
    }
    if (search.trim()) {
      result = result.filter(e =>
        e.title.toLowerCase().includes(search.toLowerCase()) ||
        e.location?.toLowerCase().includes(search.toLowerCase())
      );
    }
    setFiltered(result);
  }, [search, activeCategory, events]);

  async function fetchEvents() {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .eq('is_public', true)
      .eq('status', 'published')
      .order('start_date', { ascending: true });

    if (!error) setEvents(data || []);
    setLoading(false);
    setRefreshing(false);
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchEvents(); }} />}
    >
     {/* Header */}
<View style={styles.header}>
  <View style={styles.headerTop}>
    <View>
      <Text style={styles.greeting}>⚡ EventForge</Text>
      <Text style={styles.subtitle}>Discover & manage events</Text>
    </View>
    <TouchableOpacity
      style={styles.bellButton}
      onPress={() => router.push('/notifications')}
    >
      <Text style={styles.bellIcon}>🔔</Text>
    </TouchableOpacity>
  </View>

  {/* Search Bar */}
  <View style={styles.searchBar}>
    <Text style={styles.searchIcon}>🔍</Text>
    <TextInput
      style={styles.searchInput}
      placeholder="Search events or locations..."
      placeholderTextColor="rgba(255,255,255,0.6)"
      value={search}
      onChangeText={setSearch}
    />
    {search.length > 0 && (
      <TouchableOpacity onPress={() => setSearch('')}>
        <Text style={styles.clearSearch}>✕</Text>
      </TouchableOpacity>
    )}
  </View>
</View>

      {/* Create Event Button */}
      <TouchableOpacity style={styles.createButton} onPress={() => router.push('/create-event')}>
        <Text style={styles.createButtonText}>+ Create New Event</Text>
      </TouchableOpacity>

      {/* Category Filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll} contentContainerStyle={{ paddingHorizontal: 16 }}>
        {CATEGORIES.map(cat => (
          <TouchableOpacity
            key={cat}
            style={[styles.categoryChip, activeCategory === cat && styles.categoryChipActive]}
            onPress={() => setActiveCategory(cat)}
          >
            <Text style={[styles.categoryChipText, activeCategory === cat && styles.categoryChipTextActive]}>{cat}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Results count */}
      <View style={styles.resultsRow}>
        <Text style={styles.resultsText}>
          {filtered.length} event{filtered.length !== 1 ? 's' : ''} found
        </Text>
      </View>

      {/* Events List */}
      {loading ? (
        <Text style={styles.loadingText}>Loading...</Text>
      ) : filtered.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>🎪</Text>
          <Text style={styles.emptyText}>No events found</Text>
          <Text style={styles.emptySubtext}>Try a different search or category</Text>
        </View>
      ) : (
        <View style={styles.eventsList}>
          {filtered.map(event => (
            <TouchableOpacity
              key={event.id}
              style={styles.eventCard}
              onPress={() => router.push(`/event/${event.id}`)}
            >
              <View style={styles.eventCardInner}>
                <View style={styles.eventCardTop}>
                  <View style={styles.categoryBadge}>
                    <Text style={styles.categoryBadgeText}>{event.category || 'Event'}</Text>
                  </View>
                  {event.max_attendees && (
                    <Text style={styles.spotsText}>👥 {event.max_attendees} spots</Text>
                  )}
                </View>
                <Text style={styles.eventTitle}>{event.title}</Text>
                <Text style={styles.eventLocation}>📍 {event.location || 'TBA'}</Text>
                <Text style={styles.eventDate}>
                  📅 {event.start_date ? new Date(event.start_date).toDateString() : 'TBA'}
                </Text>
                {event.description && (
                  <Text style={styles.eventDesc} numberOfLines={2}>{event.description}</Text>
                )}
                <View style={styles.eventCardFooter}>
                  <Text style={styles.registerText}>Register →</Text>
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
  header: { padding: 24, paddingTop: 60, backgroundColor: '#6C63FF' },
  greeting: { fontSize: 28, fontWeight: '800', color: '#fff' },
  subtitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 4},
  searchBar: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10,
  },
  searchIcon: { fontSize: 16, marginRight: 8 },
  searchInput: { flex: 1, color: '#fff', fontSize: 15 },
  clearSearch: { color: 'rgba(255,255,255,0.7)', fontSize: 16, padding: 4 },
  createButton: {
    margin: 16, backgroundColor: '#6C63FF',
    borderRadius: 12, padding: 16, alignItems: 'center',
  },
  createButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  categoryScroll: { marginBottom: 8 },
  categoryChip: {
    borderWidth: 1, borderColor: '#e0e0e0',
    borderRadius: 20, paddingHorizontal: 16,
    paddingVertical: 8, marginRight: 8,
    backgroundColor: '#fff'
  },
  categoryChipActive: { backgroundColor: '#6C63FF', borderColor: '#6C63FF' },
  categoryChipText: { color: '#666', fontSize: 13 },
  categoryChipTextActive: { color: '#fff', fontWeight: '600' },
  resultsRow: { paddingHorizontal: 16, paddingVertical: 8 },
  resultsText: { fontSize: 13, color: '#999' },
  loadingText: { textAlign: 'center', padding: 32, color: '#999' },
  eventsList: { padding: 16, paddingTop: 0 },
  eventCard: {
    marginBottom: 12, backgroundColor: '#fff',
    borderRadius: 16, shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08, shadowRadius: 8, elevation: 3,
  },
  eventCardInner: { padding: 16 },
  eventCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  categoryBadge: { backgroundColor: '#6C63FF20', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  categoryBadgeText: { color: '#6C63FF', fontSize: 12, fontWeight: '600' },
  spotsText: { fontSize: 12, color: '#999' },
  eventTitle: { fontSize: 18, fontWeight: '700', color: '#333', marginBottom: 6 },
  eventLocation: { fontSize: 14, color: '#666', marginBottom: 4 },
  eventDate: { fontSize: 14, color: '#666', marginBottom: 8 },
  eventDesc: { fontSize: 13, color: '#999', lineHeight: 18, marginBottom: 8 },
  eventCardFooter: { borderTopWidth: 1, borderTopColor: '#f0f0f0', paddingTop: 10, alignItems: 'flex-end' },
  registerText: { color: '#6C63FF', fontWeight: '600', fontSize: 14 },
  emptyState: { alignItems: 'center', padding: 48 },
  emptyEmoji: { fontSize: 48, marginBottom: 16 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#333' },
  emptySubtext: { fontSize: 14, color: '#999', marginTop: 8 },

  header: { padding: 24, paddingTop: 60, backgroundColor: '#6C63FF' },
headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
bellButton: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 10, padding: 8 },
bellIcon: { fontSize: 20 },
});