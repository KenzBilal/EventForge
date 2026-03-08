import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, ActivityIndicator
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { QRCodeSVG } from 'qrcode.react';
import { supabase } from '../../lib/supabase';

export default function Ticket() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [registration, setRegistration] = useState(null);
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTicket();
  }, [id]);

  async function fetchTicket() {
    const { data: reg } = await supabase
      .from('registrations')
      .select('*')
      .eq('id', id)
      .single();

    if (reg) {
      setRegistration(reg);
      const { data: eventData } = await supabase
        .from('events')
        .select('*')
        .eq('id', reg.event_id)
        .single();
      setEvent(eventData);
    }
    setLoading(false);
  }

  async function handleShare() {
    try {
      await navigator.share({
        title: `Ticket for ${event?.title}`,
        text: `🎟 My ticket for ${event?.title}\nQR Code: ${registration?.qr_code}\nPowered by EventForge ⚡`,
      });
    } catch {
      alert(`Share this ticket:\n${registration?.qr_code}`);
    }
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#6C63FF" />
      </View>
    );
  }

  if (!registration || !event) {
    return (
      <View style={styles.centered}>
        <Text>Ticket not found</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Ticket</Text>
        <View style={{ width: 50 }} />
      </View>

      <View style={styles.ticketCard}>
        <View style={styles.ticketTop}>
          <View style={styles.ticketBadge}>
            <Text style={styles.ticketBadgeText}>{event.category || 'Event'}</Text>
          </View>
          <Text style={styles.ticketTitle}>{event.title}</Text>
          <Text style={styles.ticketLocation}>📍 {event.location || 'TBA'}</Text>
          <Text style={styles.ticketDate}>
            📅 {event.start_date ? new Date(event.start_date).toDateString() : 'TBA'}
          </Text>
        </View>

        <View style={styles.dividerRow}>
          <View style={styles.dividerCircleLeft} />
          <View style={styles.dividerLine} />
          <View style={styles.dividerCircleRight} />
        </View>

        <View style={styles.qrSection}>
          <Text style={styles.qrLabel}>Scan at entrance</Text>
          <View style={styles.qrContainer}>
            <QRCodeSVG
  value={registration.qr_code}
  size={200}
  fgColor="#1a1a1a"
  bgColor="#fff"
/>
          </View>
          <Text style={styles.qrCode}>{registration.qr_code.slice(0, 20)}...</Text>
        </View>

        <View style={styles.ticketBottom}>
          <View style={styles.ticketInfoRow}>
            <View style={styles.ticketInfoItem}>
              <Text style={styles.ticketInfoLabel}>Role</Text>
              <Text style={styles.ticketInfoValue}>{registration.role}</Text>
            </View>
            <View style={styles.ticketInfoItem}>
              <Text style={styles.ticketInfoLabel}>Status</Text>
              <Text style={[styles.ticketInfoValue, { color: '#22c55e' }]}>{registration.status}</Text>
            </View>
            <View style={styles.ticketInfoItem}>
              <Text style={styles.ticketInfoLabel}>Ticket ID</Text>
              <Text style={styles.ticketInfoValue}>#{registration.id.slice(0, 6)}</Text>
            </View>
          </View>
        </View>
      </View>

      <Text style={styles.poweredBy}>⚡ Powered by EventForge</Text>

      <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
        <Text style={styles.shareButtonText}>Share Ticket 📤</Text>
      </TouchableOpacity>

      <TouchableOpacity
  style={styles.certButton}
  onPress={() => router.push(`/certificate/${id}`)}
>
  <Text style={styles.certButtonText}>🏆 Get Certificate</Text>
</TouchableOpacity>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f8ff' },
  scrollContent: { paddingBottom: 40 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', padding: 24, paddingTop: 60,
    backgroundColor: '#6C63FF'
  },
  backText: { color: '#fff', fontSize: 16 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  ticketCard: {
    margin: 16, backgroundColor: '#fff',
    borderRadius: 20, overflow: 'hidden',
    shadowColor: '#6C63FF', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2, shadowRadius: 16, elevation: 8,
  },
  ticketTop: { backgroundColor: '#6C63FF', padding: 24 },
  ticketBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20, paddingHorizontal: 12,
    paddingVertical: 4, alignSelf: 'flex-start', marginBottom: 12
  },
  ticketBadgeText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  ticketTitle: { fontSize: 22, fontWeight: '800', color: '#fff', marginBottom: 8 },
  ticketLocation: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginBottom: 4 },
  ticketDate: { fontSize: 14, color: 'rgba(255,255,255,0.8)' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff' },
  dividerCircleLeft: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: '#f8f8ff', marginLeft: -12,
  },
  dividerLine: {
    flex: 1, height: 1,
    borderWidth: 1, borderColor: '#e0e0e0',
    borderStyle: 'dashed',
  },
  dividerCircleRight: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: '#f8f8ff', marginRight: -12,
  },
  qrSection: { padding: 24, alignItems: 'center' },
  qrLabel: { fontSize: 14, color: '#999', marginBottom: 16, fontWeight: '600' },
  qrContainer: {
    padding: 16, backgroundColor: '#fff',
    borderRadius: 12, borderWidth: 1,
    borderColor: '#f0f0f0', marginBottom: 12
  },
  qrCode: { fontSize: 12, color: '#999' },
  ticketBottom: {
    backgroundColor: '#fafafa',
    borderTopWidth: 1, borderTopColor: '#f0f0f0',
    padding: 16
  },
  ticketInfoRow: { flexDirection: 'row', justifyContent: 'space-around' },
  ticketInfoItem: { alignItems: 'center' },
  ticketInfoLabel: { fontSize: 12, color: '#999', marginBottom: 4 },
  ticketInfoValue: { fontSize: 14, fontWeight: '700', color: '#333' },
  poweredBy: { textAlign: 'center', color: '#999', fontSize: 13, marginTop: 8 },
  shareButton: {
    margin: 16, backgroundColor: '#6C63FF',
    borderRadius: 12, padding: 16, alignItems: 'center'
  },
  shareButtonText: { color: '#fff', fontWeight: '700', fontSize: 16 },

  certButton: {
  margin: 16, marginTop: 0,
  borderWidth: 1, borderColor: '#6C63FF',
  borderRadius: 12, padding: 16, alignItems: 'center'
},
certButtonText: { color: '#6C63FF', fontWeight: '700', fontSize: 16 },

});