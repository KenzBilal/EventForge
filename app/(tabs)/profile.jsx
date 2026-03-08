import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, TextInput, Alert, ActivityIndicator
} from 'react-native';
import { supabase } from '../../lib/supabase';

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  async function fetchProfile() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (data) {
      setProfile(data);
      setFullName(data.full_name || '');
      setPhone(data.phone || '');
      setOrganization(data.organization || '');
    }
    setLoading(false);
  }

  async function saveProfile() {
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();

    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName, phone, organization })
      .eq('id', user.id);

    setSaving(false);
    if (error) {
      Alert.alert('Error', error.message);
    } else {
      setEditing(false);
      Alert.alert('Saved!', 'Profile updated successfully');
      fetchProfile();
    }
  }
async function handleLogout() {
  const confirm = window.confirm('Are you sure you want to logout?');
  if (confirm) {
    await supabase.auth.signOut();
  }
}

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#6C63FF" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {fullName ? fullName[0].toUpperCase() : '?'}
          </Text>
        </View>
        <Text style={styles.name}>{fullName || 'Your Name'}</Text>
        <Text style={styles.email}>{profile?.email}</Text>
      </View>

      {/* Profile Form */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Profile Info</Text>
          <TouchableOpacity onPress={() => editing ? saveProfile() : setEditing(true)}>
            {saving
              ? <ActivityIndicator size="small" color="#6C63FF" />
              : <Text style={styles.editButton}>{editing ? 'Save' : 'Edit'}</Text>
            }
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Full Name</Text>
        <TextInput
          style={[styles.input, !editing && styles.inputDisabled]}
          value={fullName}
          onChangeText={setFullName}
          editable={editing}
          placeholder="Your full name"
        />

        <Text style={styles.label}>Phone</Text>
        <TextInput
          style={[styles.input, !editing && styles.inputDisabled]}
          value={phone}
          onChangeText={setPhone}
          editable={editing}
          placeholder="Your phone number"
          keyboardType="phone-pad"
        />

        <Text style={styles.label}>Organization</Text>
        <TextInput
          style={[styles.input, !editing && styles.inputDisabled]}
          value={organization}
          onChangeText={setOrganization}
          editable={editing}
          placeholder="Your organization"
        />

        {editing && (
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => setEditing(false)}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f8ff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    backgroundColor: '#6C63FF', padding: 32,
    paddingTop: 60, alignItems: 'center'
  },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center', alignItems: 'center', marginBottom: 12
  },
  avatarText: { fontSize: 32, fontWeight: '800', color: '#fff' },
  name: { fontSize: 22, fontWeight: '700', color: '#fff' },
  email: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  section: {
    backgroundColor: '#fff', margin: 16,
    borderRadius: 12, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 16
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#333' },
  editButton: { color: '#6C63FF', fontWeight: '700', fontSize: 15 },
  label: { fontSize: 13, fontWeight: '600', color: '#666', marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: '#e0e0e0',
    borderRadius: 10, padding: 12, fontSize: 15,
    marginBottom: 14, backgroundColor: '#fafafa'
  },
  inputDisabled: { backgroundColor: '#f5f5f5', color: '#999' },
  cancelButton: { alignItems: 'center', padding: 12 },
  cancelButtonText: { color: '#999', fontSize: 15 },
  logoutButton: {
    margin: 16, marginTop: 0, backgroundColor: '#fff',
    borderRadius: 12, padding: 16, alignItems: 'center',
    borderWidth: 1, borderColor: '#ffebeb'
  },
  logoutText: { color: '#ef4444', fontWeight: '700', fontSize: 15 },
});