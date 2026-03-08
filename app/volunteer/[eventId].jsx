import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, TextInput, ActivityIndicator
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../lib/supabase';

export default function VolunteerPage() {
  const { eventId } = useLocalSearchParams();
  const router = useRouter();
  const [event, setEvent] = useState(null);
  const [roles, setRoles] = useState([]);
  const [applications, setApplications] = useState([]);
  const [isOrganizer, setIsOrganizer] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('roles');
  const [showAddRole, setShowAddRole] = useState(false);
  const [newRole, setNewRole] = useState({ title: '', description: '', max_volunteers: '', requirements: '' });

  useEffect(() => { fetchData(); }, [eventId]);

  async function fetchData() {
    const { data: { user } } = await supabase.auth.getUser();

    const { data: eventData } = await supabase
      .from('events').select('*').eq('id', eventId).single();

    const { data: rolesData } = await supabase
      .from('volunteer_roles').select('*').eq('event_id', eventId);

    if (eventData) {
      setEvent(eventData);
      setIsOrganizer(user?.id === eventData.organizer_id);
    }
    setRoles(rolesData || []);

    if (user?.id === eventData?.organizer_id) {
      const { data: apps } = await supabase
        .from('volunteer_applications')
        .select('*, volunteer_roles(title), profiles(full_name, email)')
        .eq('event_id', eventId)
        .order('applied_at', { ascending: false });
      setApplications(apps || []);
    }

    setLoading(false);
  }

  async function handleAddRole() {
    if (!newRole.title) { alert('Role title is required'); return; }

    const { error } = await supabase.from('volunteer_roles').insert({
      event_id: eventId,
      title: newRole.title,
      description: newRole.description,
      max_volunteers: newRole.max_volunteers ? parseInt(newRole.max_volunteers) : null,
      requirements: newRole.requirements,
    });

    if (error) { alert('Error: ' + error.message); return; }
    setNewRole({ title: '', description: '', max_volunteers: '', requirements: '' });
    setShowAddRole(false);
    fetchData();
  }

  async function handleDeleteRole(roleId) {
    const confirm = window.confirm('Delete this role?');
    if (!confirm) return;
    await supabase.from('volunteer_roles').delete().eq('id', roleId);
    fetchData();
  }

  async function handleUpdateApplication(appId, status, notes) {
    await supabase.from('volunteer_applications').update({
      status,
      organizer_notes: notes,
      reviewed_at: new Date().toISOString(),
    }).eq('id', appId);
    fetchData();
  }

  function getStatusColor(status) {
    switch (status) {
      case 'approved': return '#22c55e';
      case 'rejected': return '#ef4444';
      default: return '#f59e0b';
    }
  }

  if (loading) return <View style={styles.centered}><ActivityIndicator size="large" color="#6C63FF" /></View>;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Volunteers</Text>
        <Text style={styles.eventName} numberOfLines={1}>{event?.title}</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'roles' && styles.tabActive]}
          onPress={() => setActiveTab('roles')}
        >
          <Text style={[styles.tabText, activeTab === 'roles' && styles.tabTextActive]}>
            Roles ({roles.length})
          </Text>
        </TouchableOpacity>
        {isOrganizer && (
          <TouchableOpacity
            style={[styles.tab, activeTab === 'applications' && styles.tabActive]}
            onPress={() => setActiveTab('applications')}
          >
            <Text style={[styles.tabText, activeTab === 'applications' && styles.tabTextActive]}>
              Applications ({applications.length})
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Roles Tab */}
      {activeTab === 'roles' && (
        <View style={styles.content}>
          {isOrganizer && (
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => setShowAddRole(!showAddRole)}
            >
              <Text style={styles.addButtonText}>
                {showAddRole ? '✕ Cancel' : '+ Add Volunteer Role'}
              </Text>
            </TouchableOpacity>
          )}

          {/* Add Role Form */}
          {showAddRole && (
            <View style={styles.addRoleForm}>
              <Text style={styles.formTitle}>New Volunteer Role</Text>

              <Text style={styles.label}>Role Title *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Registration Desk, Photography"
                value={newRole.title}
                onChangeText={v => setNewRole(p => ({ ...p, title: v }))}
              />

              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.textarea]}
                placeholder="What will volunteers do in this role?"
                value={newRole.description}
                onChangeText={v => setNewRole(p => ({ ...p, description: v }))}
                multiline numberOfLines={3}
              />

              <Text style={styles.label}>Max Volunteers</Text>
              <TextInput
                style={styles.input}
                placeholder="Leave empty for unlimited"
                value={newRole.max_volunteers}
                onChangeText={v => setNewRole(p => ({ ...p, max_volunteers: v }))}
                keyboardType="numeric"
              />

              <Text style={styles.label}>Requirements</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Must have laptop, photography experience"
                value={newRole.requirements}
                onChangeText={v => setNewRole(p => ({ ...p, requirements: v }))}
              />

              <TouchableOpacity style={styles.saveButton} onPress={handleAddRole}>
                <Text style={styles.saveButtonText}>Save Role</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Roles List */}
          {roles.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>🙋</Text>
              <Text style={styles.emptyText}>No volunteer roles yet</Text>
              {isOrganizer && <Text style={styles.emptySubtext}>Add roles to start accepting volunteers</Text>}
            </View>
          ) : (
            roles.map(role => (
              <View key={role.id} style={styles.roleCard}>
                <View style={styles.roleCardTop}>
                  <Text style={styles.roleTitle}>{role.title}</Text>
                  {isOrganizer && (
                    <TouchableOpacity onPress={() => handleDeleteRole(role.id)}>
                      <Text style={styles.deleteText}>🗑</Text>
                    </TouchableOpacity>
                  )}
                </View>
                {role.description && <Text style={styles.roleDesc}>{role.description}</Text>}
                {role.requirements && (
                  <View style={styles.requirementsBox}>
                    <Text style={styles.requirementsLabel}>Requirements:</Text>
                    <Text style={styles.requirementsText}>{role.requirements}</Text>
                  </View>
                )}
                <View style={styles.roleFooter}>
                  {role.max_volunteers && (
                    <Text style={styles.roleSpots}>👥 Max {role.max_volunteers} volunteers</Text>
                  )}
                  {!isOrganizer && (
                    <TouchableOpacity
                      style={styles.applyButton}
                      onPress={() => router.push(`/volunteer/apply/${role.id}?eventId=${eventId}`)}
                    >
                      <Text style={styles.applyButtonText}>Apply →</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))
          )}
        </View>
      )}

      {/* Applications Tab */}
      {activeTab === 'applications' && isOrganizer && (
        <View style={styles.content}>
          {applications.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>📋</Text>
              <Text style={styles.emptyText}>No applications yet</Text>
            </View>
          ) : (
            applications.map(app => (
              <View key={app.id} style={styles.appCard}>
                <View style={styles.appCardTop}>
                  <View>
                    <Text style={styles.appName}>{app.profiles?.full_name || 'Unknown'}</Text>
                    <Text style={styles.appEmail}>{app.profiles?.email}</Text>
                    <Text style={styles.appRole}>Role: {app.volunteer_roles?.title}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(app.status) + '20' }]}>
                    <Text style={[styles.statusText, { color: getStatusColor(app.status) }]}>{app.status}</Text>
                  </View>
                </View>

                {app.message && (
                  <View style={styles.messageBox}>
                    <Text style={styles.messageLabel}>Message:</Text>
                    <Text style={styles.messageText}>{app.message}</Text>
                  </View>
                )}

                <Text style={styles.appDate}>Applied: {new Date(app.applied_at).toDateString()}</Text>

                {app.status === 'pending' && (
                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={styles.approveBtn}
                      onPress={() => handleUpdateApplication(app.id, 'approved', app.organizer_notes)}
                    >
                      <Text style={styles.approveBtnText}>✓ Approve</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.rejectBtn}
                      onPress={() => handleUpdateApplication(app.id, 'rejected', app.organizer_notes)}
                    >
                      <Text style={styles.rejectBtnText}>✕ Reject</Text>
                    </TouchableOpacity>
                  </View>
                )}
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
  header: { backgroundColor: '#6C63FF', padding: 24, paddingTop: 60 },
  backText: { color: '#fff', fontSize: 16, marginBottom: 8 },
  title: { fontSize: 26, fontWeight: '800', color: '#fff' },
  eventName: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  tabs: { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  tab: { flex: 1, padding: 16, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: '#6C63FF' },
  tabText: { color: '#999', fontWeight: '600' },
  tabTextActive: { color: '#6C63FF' },
  content: { padding: 16 },
  addButton: { backgroundColor: '#6C63FF', borderRadius: 12, padding: 14, alignItems: 'center', marginBottom: 16 },
  addButtonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  addRoleForm: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  formTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', color: '#555', marginBottom: 6, marginTop: 4 },
  input: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 10, padding: 12, fontSize: 14, marginBottom: 8, backgroundColor: '#fafafa' },
  textarea: { height: 80, textAlignVertical: 'top' },
  saveButton: { backgroundColor: '#6C63FF', borderRadius: 10, padding: 14, alignItems: 'center', marginTop: 8 },
  saveButtonText: { color: '#fff', fontWeight: '700' },
  emptyState: { alignItems: 'center', padding: 48 },
  emptyEmoji: { fontSize: 48, marginBottom: 16 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#333' },
  emptySubtext: { fontSize: 14, color: '#999', marginTop: 8 },
  roleCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  roleCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  roleTitle: { fontSize: 16, fontWeight: '700', color: '#333', flex: 1 },
  deleteText: { fontSize: 18 },
  roleDesc: { fontSize: 14, color: '#666', marginBottom: 8, lineHeight: 20 },
  requirementsBox: { backgroundColor: '#f8f8ff', borderRadius: 8, padding: 10, marginBottom: 8 },
  requirementsLabel: { fontSize: 12, fontWeight: '600', color: '#999', marginBottom: 4 },
  requirementsText: { fontSize: 13, color: '#555' },
  roleFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  roleSpots: { fontSize: 13, color: '#999' },
  applyButton: { backgroundColor: '#6C63FF20', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8 },
  applyButtonText: { color: '#6C63FF', fontWeight: '700', fontSize: 14 },
  appCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  appCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  appName: { fontSize: 15, fontWeight: '700', color: '#333' },
  appEmail: { fontSize: 13, color: '#999', marginTop: 2 },
  appRole: { fontSize: 13, color: '#6C63FF', marginTop: 4, fontWeight: '600' },
  statusBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  statusText: { fontSize: 12, fontWeight: '600' },
  messageBox: { backgroundColor: '#f8f8ff', borderRadius: 8, padding: 10, marginBottom: 8 },
  messageLabel: { fontSize: 12, fontWeight: '600', color: '#999', marginBottom: 4 },
  messageText: { fontSize: 13, color: '#555' },
  appDate: { fontSize: 12, color: '#999', marginBottom: 12 },
  actionRow: { flexDirection: 'row', gap: 8 },
  approveBtn: { flex: 1, backgroundColor: '#22c55e20', borderRadius: 8, padding: 10, alignItems: 'center' },
  approveBtnText: { color: '#22c55e', fontWeight: '700' },
  rejectBtn: { flex: 1, backgroundColor: '#ef444420', borderRadius: 8, padding: 10, alignItems: 'center' },
  rejectBtnText: { color: '#ef4444', fontWeight: '700' },
});