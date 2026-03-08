import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Alert, ActivityIndicator
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../lib/supabase';

export default function EventDetail() {
  const [waitlist, setWaitlist] = useState([]);
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [event, setEvent] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isOrganizer, setIsOrganizer] = useState(false);
  const [activeTab, setActiveTab] = useState('details');

  useEffect(() => {
    fetchEvent();
  }, [id]);

  async function fetchEvent() {
    const { data: { user } } = await supabase.auth.getUser();

    const { data: eventData } = await supabase
      .from('events')
      .select('*')
      .eq('id', id)
      .single();

    if (eventData) {
      setEvent(eventData);
      setIsOrganizer(user?.id === eventData.organizer_id);

     if (user?.id === eventData.organizer_id) {
  const { data: regs } = await supabase
    .from('registrations')
    .select('*')
    .eq('event_id', id)
    .order('registered_at', { ascending: false });
  setRegistrations(regs || []);

  const { data: wl } = await supabase
    .from('waitlist')
    .select('*')
    .eq('event_id', id)
    .order('joined_at', { ascending: true });
  setWaitlist(wl || []);
}
    }
    setLoading(false);
  }

  async function handleDelete() {
    const confirm = window.confirm('Delete this event? This cannot be undone.');
    if (confirm) {
      await supabase.from('events').delete().eq('id', id);
      router.replace('/(tabs)/my-events');
    }
  }

  async function handleClone() {
  const confirm = window.confirm('Clone this event? A copy will be saved as a draft.');
  if (!confirm) return;

  const { data: { user } } = await supabase.auth.getUser();

  const slug = event.title.toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') + '-clone-' + Date.now();

  const { error } = await supabase.from('events').insert({
    organizer_id: user.id,
    title: event.title + ' (Copy)',
    description: event.description,
    location: event.location,
    category: event.category,
    start_date: event.start_date,
    end_date: event.end_date,
    max_attendees: event.max_attendees,
    is_public: event.is_public,
    status: 'draft',
    slug,
  });

  if (error) {
    alert('Error cloning event: ' + error.message);
  } else {
    alert('Event cloned! Find it in My Events as a draft. 📋');
    router.push('/(tabs)/my-events');
  }
}

function handleShare() {
  const eventUrl = `${window.location.origin}/event/${id}`;
  const text = `🎉 ${event.title}\n📍 ${event.location || 'TBA'}\n📅 ${event.start_date ? new Date(event.start_date).toDateString() : 'TBA'}\n\nRegister here: ${eventUrl}`;

  const options = [
    { name: 'WhatsApp', url: `https://wa.me/?text=${encodeURIComponent(text)}` },
    { name: 'Telegram', url: `https://t.me/share/url?url=${encodeURIComponent(eventUrl)}&text=${encodeURIComponent(text)}` },
    { name: 'Twitter/X', url: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}` },
    { name: 'Copy Link', url: null },
  ];

  const choice = window.prompt(
    `Share "${event.title}"\n\nChoose platform:\n1. WhatsApp\n2. Telegram\n3. Twitter/X\n4. Copy Link\n\nEnter number:`
  );

  if (choice === '1') window.open(options[0].url, '_blank');
  else if (choice === '2') window.open(options[1].url, '_blank');
  else if (choice === '3') window.open(options[2].url, '_blank');
  else if (choice === '4') {
    navigator.clipboard.writeText(eventUrl);
    alert('Link copied! 📋');
  }
}


async function handleSaveTemplate() {
  const name = window.prompt('Template name:', event.title);
  if (!name) return;

  const { data: { user } } = await supabase.auth.getUser();

  const { error } = await supabase.from('event_templates').insert({
    organizer_id: user.id,
    name,
    description: `Template based on ${event.title}`,
    template_data: {
      title: event.title,
      description: event.description,
      category: event.category,
      location: event.location,
      max_attendees: event.max_attendees,
      is_public: event.is_public,
    }
  });

  if (error) { alert('Error: ' + error.message); }
  else { alert('Template saved! 💾 Find it in Browse Templates.'); }
}

  async function handleRegister() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  // Check if already registered
  const { data: existing } = await supabase
    .from('registrations')
    .select('id')
    .eq('event_id', id)
    .eq('user_id', user.id)
    .single();

  if (existing) {
    alert('You are already registered for this event.');
    return;
  }

  // Check if already on waitlist
  const { data: onWaitlist } = await supabase
    .from('waitlist')
    .select('id')
    .eq('event_id', id)
    .eq('user_id', user.id)
    .single();

  if (onWaitlist) {
    alert('You are already on the waitlist for this event.');
    return;
  }

  // Check if event is full
  if (event.max_attendees) {
    const { count } = await supabase
      .from('registrations')
      .select('*', { count: 'exact', head: true })
      .eq('event_id', id)
      .eq('status', 'confirmed');

    if (count >= event.max_attendees) {
      // Add to waitlist
      const { error } = await supabase.from('waitlist').insert({
        event_id: id,
        user_id: user.id,
      });

      if (error) {
        alert('Error joining waitlist: ' + error.message);
      } else {
        alert('Event is full! You have been added to the waitlist. You will be notified when a spot opens. 🎟');
      }
      return;
    }
  }

  // Register normally
  const qr_code = `${id}-${user.id}-${Date.now()}`;

  const { error } = await supabase.from('registrations').insert({
    event_id: id,
    user_id: user.id,
    role: 'attendee',
    status: 'confirmed',
    qr_code,
  });

  if (error) {
    alert('Error: ' + error.message);
  } else {
    const { data: regData } = await supabase
      .from('registrations')
      .select('id')
      .eq('event_id', id)
      .eq('user_id', user.id)
      .single();

    fetchEvent();
    const view = window.confirm('Registered! 🎉 View your ticket now?');
    if (view && regData) router.push(`/ticket/${regData.id}`);
  }

  // Send notification to organizer
await supabase.from('notifications').insert({
  user_id: event.organizer_id,
  event_id: id,
  title: 'New Registration! 🎟',
  message: `Someone just registered for ${event.title}`,
  type: 'registration',
});

}


  function getStatusColor(status) {
    switch (status) {
      case 'confirmed': return '#22c55e';
      case 'pending': return '#f59e0b';
      case 'rejected': return '#ef4444';
      default: return '#999';
    }
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#6C63FF" />
      </View>
    );
  }

  if (!event) {
    return (
      <View style={styles.centered}>
        <Text>Event not found</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <View style={styles.headerRight}>
          {isOrganizer && (
            <TouchableOpacity onPress={handleDelete} style={styles.deleteButton}>
              <Text style={styles.deleteText}>🗑</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.banner}>
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryText}>{event.category || 'Event'}</Text>
        </View>
        <Text style={styles.eventTitle}>{event.title}</Text>
        <View style={styles.statusRow}>
          <View style={[styles.statusBadge, { backgroundColor: event.status === 'published' ? '#22c55e20' : '#f59e0b20' }]}>
            <Text style={[styles.statusText, { color: event.status === 'published' ? '#22c55e' : '#f59e0b' }]}>
              {event.status}
            </Text>
          </View>
          <Text style={styles.visibilityText}>{event.is_public ? '🌍 Public' : '🔒 Private'}</Text>
        </View>
      </View>

      {isOrganizer && (
  <View style={styles.tabs}>
    {['details', 'registrations', 'waitlist'].map(tab => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, activeTab === tab && styles.tabActive]}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                {tab === 'details' ? 'Details' : tab === 'registrations' ? `Registered (${registrations.length})` : `Waitlist (${waitlist.length})`}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {activeTab === 'details' && (
        <View style={styles.content}>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoIcon}>📍</Text>
              <Text style={styles.infoText}>{event.location || 'TBA'}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoIcon}>📅</Text>
              <Text style={styles.infoText}>
                {event.start_date ? new Date(event.start_date).toDateString() : 'TBA'}
              </Text>
            </View>
            {event.end_date && (
              <View style={styles.infoRow}>
                <Text style={styles.infoIcon}>🏁</Text>
                <Text style={styles.infoText}>{new Date(event.end_date).toDateString()}</Text>
              </View>
            )}
            <View style={styles.infoRow}>
              <Text style={styles.infoIcon}>👥</Text>
              <Text style={styles.infoText}>
                {event.max_attendees ? `Max ${event.max_attendees} attendees` : 'Unlimited attendees'}
              </Text>
            </View>
          </View>

          {event.description && (
            <View style={styles.descCard}>
              <Text style={styles.descTitle}>About this event</Text>
              <Text style={styles.descText}>{event.description}</Text>
            </View>
          )}

       {!isOrganizer && event.status === 'published' && (
  <TouchableOpacity
    style={styles.registerButton}
    onPress={async () => {
      const { data } = await supabase
        .from('form_fields')
        .select('id')
        .eq('event_id', id)
        .limit(1);
      if (data && data.length > 0) {
        router.push(`/form/fill/${id}`);
      } else {
        handleRegister();
      }
    }}
  >
    <Text style={styles.registerButtonText}>Register for this Event 🎟</Text>
  </TouchableOpacity>
)}



{event.status === 'published' && (
  <TouchableOpacity
    style={styles.volunteerButton}
    onPress={() => router.push(`/volunteer/${id}`)}
  >
    <Text style={styles.volunteerButtonText}>🙋 Volunteer for this Event</Text>
  </TouchableOpacity>

)}

<TouchableOpacity
  style={styles.shareEventButton}
  onPress={handleShare}
>
  <Text style={styles.shareEventButtonText}>📤 Share Event</Text>
</TouchableOpacity>

{event.status === 'published' && (
  <TouchableOpacity
    style={styles.volunteerButton}
    onPress={() => router.push(`/polls/${id}`)}
  >
    <Text style={styles.volunteerButtonText}>🗳️ View Polls</Text>
  </TouchableOpacity>
)}

{event.status === 'published' && (
  <TouchableOpacity
    style={styles.volunteerButton}
    onPress={() => router.push(`/qa/${id}`)}
  >
    <Text style={styles.volunteerButtonText}>💬 Q&A</Text>
  </TouchableOpacity>
)}
         {isOrganizer && (
  <View style={styles.organizerActions}>
    <Text style={styles.organizerLabel}>Organizer Actions</Text>
    <TouchableOpacity
      style={styles.actionButton}
      onPress={() => router.push(`/event/edit/${id}`)}
    >
      <Text style={styles.actionButtonText}>✏️ Edit Event</Text>
    </TouchableOpacity>
    <TouchableOpacity
      style={styles.actionButton}
      onPress={handleClone}
    >
      <Text style={styles.actionButtonText}>📋 Clone Event</Text>
    </TouchableOpacity>

    <TouchableOpacity
  style={styles.actionButton}
  onPress={() => router.push(`/analytics/${id}`)}
>
  <Text style={styles.actionButtonText}>📊 View Analytics</Text>
</TouchableOpacity>

<TouchableOpacity
  style={styles.actionButton}
  onPress={() => router.push(`/form/builder/${id}`)}
>
  <Text style={styles.actionButtonText}>📋 Form Builder</Text>
</TouchableOpacity>

<TouchableOpacity
  style={styles.actionButton}
  onPress={handleSaveTemplate}
>
  <Text style={styles.actionButtonText}>💾 Save as Template</Text>
</TouchableOpacity>

<TouchableOpacity
  style={styles.actionButton}
  onPress={() => router.push('/templates')}
>
  <Text style={styles.actionButtonText}>📋 Browse Templates</Text>
</TouchableOpacity>

<TouchableOpacity
  style={styles.actionButton}
  onPress={() => router.push(`/scanner/${id}`)}
>
  <Text style={styles.actionButtonText}>📷 QR Check-in Scanner</Text>
</TouchableOpacity>

<TouchableOpacity
  style={styles.actionButton}
  onPress={() => router.push(`/polls/${id}`)}
>
  <Text style={styles.actionButtonText}>🗳️ Live Polls</Text>
</TouchableOpacity>

<TouchableOpacity
  style={styles.actionButton}
  onPress={() => router.push(`/qa/${id}`)}
>
  <Text style={styles.actionButtonText}>💬 Q&A</Text>
</TouchableOpacity>

  </View>
)}
        </View>
      )}

      {activeTab === 'registrations' && isOrganizer && (
        <View style={styles.content}>
          {registrations.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>👥</Text>
              <Text style={styles.emptyText}>No registrations yet</Text>
            </View>
          ) : (
            registrations.map(reg => (
              <View key={reg.id} style={styles.regCard}>
                <View style={styles.regCardTop}>
                  <Text style={styles.regId}>#{reg.id.slice(0, 8)}</Text>
                  <View style={[styles.regStatusBadge, { backgroundColor: getStatusColor(reg.status) + '20' }]}>
                    <Text style={[styles.regStatusText, { color: getStatusColor(reg.status) }]}>
                      {reg.status}
                    </Text>
                  </View>
                </View>
                <Text style={styles.regRole}>Role: {reg.role}</Text>
                <Text style={styles.regDate}>
                  Registered: {new Date(reg.registered_at).toDateString()}
                </Text>
              </View>
            ))
          )}
        </View>
      )}
   {activeTab === 'waitlist' && isOrganizer && (
        <View style={styles.content}>
          {waitlist.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>⏳</Text>
              <Text style={styles.emptyText}>No one on waitlist</Text>
            </View>
          ) : (
            waitlist.map(entry => (
              <View key={entry.id} style={styles.regCard}>
                <View style={styles.regCardTop}>
                  <Text style={styles.regId}>#{entry.id.slice(0, 8)}</Text>
                  <TouchableOpacity
                    style={styles.approveButton}
                    onPress={async () => {
                      const qr_code = `${id}-${entry.user_id}-${Date.now()}`;
                      await supabase.from('registrations').insert({
                        event_id: id,
                        user_id: entry.user_id,
                        role: 'attendee',
                        status: 'confirmed',
                        qr_code,
                      });
                      await supabase.from('waitlist').delete().eq('id', entry.id);
                      fetchEvent();
                      alert('Approved! User has been registered.');
                    }}
                  >
                    <Text style={styles.approveButtonText}>Approve ✓</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.regDate}>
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
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', padding: 24, paddingTop: 60,
    backgroundColor: '#6C63FF'
  },
  backButton: {},
  backText: { color: '#fff', fontSize: 16 },
  headerRight: { flexDirection: 'row', gap: 12 },
  deleteButton: { padding: 4 },
  deleteText: { fontSize: 20 },
  banner: { backgroundColor: '#6C63FF', padding: 24, paddingTop: 0 },
  categoryBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20, paddingHorizontal: 12,
    paddingVertical: 4, alignSelf: 'flex-start', marginBottom: 8
  },
  categoryText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  eventTitle: { fontSize: 26, fontWeight: '800', color: '#fff', marginBottom: 12 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  statusBadge: { borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 12, fontWeight: '600' },
  visibilityText: { color: 'rgba(255,255,255,0.8)', fontSize: 13 },
  tabs: {
    flexDirection: 'row', backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#f0f0f0'
  },
  tab: { flex: 1, padding: 16, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: '#6C63FF' },
  tabText: { color: '#999', fontWeight: '600' },
  tabTextActive: { color: '#6C63FF' },
  content: { padding: 16 },
  infoCard: {
    backgroundColor: '#fff', borderRadius: 12,
    padding: 16, marginBottom: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  infoIcon: { fontSize: 18, marginRight: 12 },
  infoText: { fontSize: 15, color: '#333', flex: 1 },
  descCard: {
    backgroundColor: '#fff', borderRadius: 12,
    padding: 16, marginBottom: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  descTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 8 },
  descText: { fontSize: 15, color: '#666', lineHeight: 22 },
  registerButton: {
    backgroundColor: '#6C63FF', borderRadius: 12,
    padding: 16, alignItems: 'center', marginTop: 8
  },
  registerButtonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  organizerActions: { marginTop: 8 },
  organizerLabel: { fontSize: 14, fontWeight: '600', color: '#999', marginBottom: 8 },
  actionButton: {
    backgroundColor: '#fff', borderRadius: 12,
    padding: 16, alignItems: 'center',
    borderWidth: 1, borderColor: '#e0e0e0', marginBottom: 8
  },
  actionButtonText: { color: '#333', fontWeight: '600', fontSize: 15 },
  emptyState: { alignItems: 'center', padding: 48 },
  emptyEmoji: { fontSize: 48, marginBottom: 16 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#333' },
  regCard: {
    backgroundColor: '#fff', borderRadius: 12,
    padding: 16, marginBottom: 8,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  regCardTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  regId: { fontSize: 13, fontWeight: '700', color: '#333' },
  regStatusBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  regStatusText: { fontSize: 12, fontWeight: '600' },
  regRole: { fontSize: 14, color: '#666', marginBottom: 4 },
  regDate: { fontSize: 13, color: '#999' },
  approveButton: {
    backgroundColor: '#22c55e20', borderRadius: 6,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  approveButtonText: { color: '#22c55e', fontWeight: '700', fontSize: 13 },
  volunteerButton: {
  borderWidth: 1, borderColor: '#6C63FF',
  borderRadius: 12, padding: 16,
  alignItems: 'center', marginTop: 8
},
volunteerButtonText: { color: '#6C63FF', fontWeight: '700', fontSize: 16 },

shareEventButton: {
  borderWidth: 1, borderColor: '#25D366',
  borderRadius: 12, padding: 16,
  alignItems: 'center', marginTop: 8
},
shareEventButtonText: { color: '#25D366', fontWeight: '700', fontSize: 16 },

});