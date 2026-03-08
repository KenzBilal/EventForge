import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';

const DEFAULT_TEMPLATES = [
  {
    id: 'default-1',
    name: '🎓 University Workshop',
    description: 'Perfect for academic workshops and seminars',
    template_data: {
      category: 'Workshop',
      description: 'Join us for an interactive workshop session. Bring your laptop and curiosity!',
      max_attendees: 50,
      is_public: true,
    }
  },
  {
    id: 'default-2',
    name: '🕌 Community Gathering',
    description: 'For mosque and community events',
    template_data: {
      category: 'Religious',
      description: 'A community gathering for all members. Everyone is welcome!',
      max_attendees: 200,
      is_public: true,
    }
  },
  {
    id: 'default-3',
    name: '💻 Hackathon',
    description: 'Full hackathon setup with teams and volunteers',
    template_data: {
      category: 'Hackathon',
      description: 'Build something amazing in 24 hours! Form teams, hack, present, win.',
      max_attendees: 100,
      is_public: true,
    }
  },
  {
    id: 'default-4',
    name: '🤝 Networking Meetup',
    description: 'Professional networking event',
    template_data: {
      category: 'Meetup',
      description: 'Connect with professionals in your field. Bring your business cards!',
      max_attendees: 80,
      is_public: true,
    }
  },
  {
    id: 'default-5',
    name: '🎤 Conference',
    description: 'Multi-speaker conference setup',
    template_data: {
      category: 'Conference',
      description: 'A full day conference featuring industry experts and thought leaders.',
      max_attendees: 300,
      is_public: true,
    }
  },
  {
    id: 'default-6',
    name: '⚽ Sports Event',
    description: 'Sports tournament or match day',
    template_data: {
      category: 'Sports',
      description: 'Come join us for an exciting sports event. All skill levels welcome!',
      max_attendees: 150,
      is_public: true,
    }
  },
];

export default function Templates() {
  const router = useRouter();
  const [myTemplates, setMyTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('default');

  useEffect(() => { fetchTemplates(); }, []);

  async function fetchTemplates() {
    const { data: { user } } = await supabase.auth.getUser();
    const { data } = await supabase
      .from('event_templates')
      .select('*')
      .eq('organizer_id', user.id)
      .order('created_at', { ascending: false });
    setMyTemplates(data || []);
    setLoading(false);
  }

  async function useTemplate(template) {
    const data = template.template_data;
    const slug = (data.title || template.name).toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') + '-' + Date.now();

    const { data: { user } } = await supabase.auth.getUser();

    const { data: newEvent, error } = await supabase.from('events').insert({
      organizer_id: user.id,
      title: data.title || template.name,
      description: data.description || '',
      category: data.category || '',
      location: data.location || '',
      max_attendees: data.max_attendees || null,
      is_public: data.is_public ?? true,
      status: 'draft',
      slug,
    }).select().single();

    if (error) {
      alert('Error: ' + error.message);
    } else {
      alert('Event created from template! Edit it to add your details. 🎉');
      router.push(`/event/edit/${newEvent.id}`);
    }
  }

  async function deleteTemplate(id) {
    const confirm = window.confirm('Delete this template?');
    if (!confirm) return;
    await supabase.from('event_templates').delete().eq('id', id);
    fetchTemplates();
  }

  if (loading) return <View style={styles.centered}><ActivityIndicator size="large" color="#6C63FF" /></View>;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Event Templates</Text>
        <Text style={styles.subtitle}>Start faster with pre-built templates</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'default' && styles.tabActive]}
          onPress={() => setActiveTab('default')}
        >
          <Text style={[styles.tabText, activeTab === 'default' && styles.tabTextActive]}>
            Default ({DEFAULT_TEMPLATES.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'mine' && styles.tabActive]}
          onPress={() => setActiveTab('mine')}
        >
          <Text style={[styles.tabText, activeTab === 'mine' && styles.tabTextActive]}>
            My Templates ({myTemplates.length})
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {activeTab === 'default' && (
          <>
            <Text style={styles.sectionHint}>Tap a template to instantly create an event from it</Text>
            {DEFAULT_TEMPLATES.map(template => (
              <View key={template.id} style={styles.templateCard}>
                <View style={styles.templateInfo}>
                  <Text style={styles.templateName}>{template.name}</Text>
                  <Text style={styles.templateDesc}>{template.description}</Text>
                  <View style={styles.templateMeta}>
                    <Text style={styles.metaTag}>📂 {template.template_data.category}</Text>
                    <Text style={styles.metaTag}>👥 Max {template.template_data.max_attendees}</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.useButton}
                  onPress={() => useTemplate(template)}
                >
                  <Text style={styles.useButtonText}>Use →</Text>
                </TouchableOpacity>
              </View>
            ))}
          </>
        )}

        {activeTab === 'mine' && (
          <>
            {myTemplates.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyEmoji}>📋</Text>
                <Text style={styles.emptyText}>No saved templates yet</Text>
                <Text style={styles.emptySubtext}>Save an event as template from the event detail page</Text>
              </View>
            ) : (
              myTemplates.map(template => (
                <View key={template.id} style={styles.templateCard}>
                  <View style={styles.templateInfo}>
                    <Text style={styles.templateName}>{template.name}</Text>
                    {template.description && (
                      <Text style={styles.templateDesc}>{template.description}</Text>
                    )}
                    <Text style={styles.templateDate}>
                      Saved {new Date(template.created_at).toDateString()}
                    </Text>
                  </View>
                  <View style={styles.templateActions}>
                    <TouchableOpacity
                      style={styles.useButton}
                      onPress={() => useTemplate(template)}
                    >
                      <Text style={styles.useButtonText}>Use →</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.deleteButton}
                      onPress={() => deleteTemplate(template.id)}
                    >
                      <Text style={styles.deleteButtonText}>🗑</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </>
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
  subtitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  tabs: { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  tab: { flex: 1, padding: 16, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: '#6C63FF' },
  tabText: { color: '#999', fontWeight: '600' },
  tabTextActive: { color: '#6C63FF' },
  content: { padding: 16 },
  sectionHint: { fontSize: 13, color: '#999', marginBottom: 12 },
  templateCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16,
    marginBottom: 12, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  templateInfo: { flex: 1, marginRight: 12 },
  templateName: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 4 },
  templateDesc: { fontSize: 13, color: '#666', marginBottom: 8 },
  templateMeta: { flexDirection: 'row', gap: 8 },
  metaTag: { fontSize: 12, color: '#6C63FF', backgroundColor: '#6C63FF10', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  templateDate: { fontSize: 12, color: '#999' },
  templateActions: { alignItems: 'center', gap: 8 },
  useButton: { backgroundColor: '#6C63FF', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  useButtonText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  deleteButton: { padding: 4 },
  deleteButtonText: { fontSize: 18 },
  emptyState: { alignItems: 'center', padding: 48 },
  emptyEmoji: { fontSize: 48, marginBottom: 16 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#333' },
  emptySubtext: { fontSize: 14, color: '#999', marginTop: 8, textAlign: 'center' },
});