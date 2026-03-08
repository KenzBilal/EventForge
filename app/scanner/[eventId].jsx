import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../lib/supabase';

export default function QRScanner() {
  const { eventId } = useLocalSearchParams();
  const router = useRouter();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [lastScan, setLastScan] = useState(null);
  const [manualCode, setManualCode] = useState('');
  const [checkedIn, setCheckedIn] = useState([]);
  const [activeTab, setActiveTab] = useState('scanner');

  useEffect(() => { fetchData(); }, [eventId]);

  async function fetchData() {
    const { data: eventData } = await supabase
      .from('events').select('*').eq('id', eventId).single();
    setEvent(eventData);

    const { data: regs } = await supabase
      .from('registrations')
      .select('*')
      .eq('event_id', eventId)
      .eq('status', 'checked_in');
    setCheckedIn(regs || []);
    setLoading(false);
  }

  async function processQRCode(qrCode) {
    if (scanning) return;
    setScanning(true);

    const { data: reg } = await supabase
      .from('registrations')
      .select('*, profiles(full_name, email)')
      .eq('qr_code', qrCode)
      .eq('event_id', eventId)
      .single();

    if (!reg) {
      setLastScan({ success: false, message: 'Invalid QR code or wrong event ❌' });
      setScanning(false);
      return;
    }

    if (reg.status === 'checked_in') {
      setLastScan({
        success: false,
        message: `Already checked in! ⚠️`,
        name: reg.profiles?.full_name,
      });
      setScanning(false);
      return;
    }

    await supabase.from('registrations')
      .update({ status: 'checked_in' })
      .eq('id', reg.id);

    setLastScan({
      success: true,
      message: 'Check-in successful! ✅',
      name: reg.profiles?.full_name || 'Attendee',
      role: reg.role,
    });

    fetchData();
    setScanning(false);
  }

  async function handleManualEntry() {
    if (!manualCode.trim()) { alert('Enter a QR code'); return; }
    await processQRCode(manualCode.trim());
    setManualCode('');
  }

  // Web-based QR scanner using camera
  async function startWebScanner() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      const video = document.createElement('video');
      video.srcObject = stream;
      video.play();

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      const interval = setInterval(async () => {
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0);

          // Use BarcodeDetector if available
          if ('BarcodeDetector' in window) {
            const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
            try {
              const barcodes = await detector.detect(canvas);
              if (barcodes.length > 0) {
                clearInterval(interval);
                stream.getTracks().forEach(t => t.stop());
                await processQRCode(barcodes[0].rawValue);
              }
            } catch (e) {}
          }
        }
      }, 500);

      alert('Camera started! Point at a QR code. Note: Use manual entry if camera scanning fails.');

      setTimeout(() => {
        clearInterval(interval);
        stream.getTracks().forEach(t => t.stop());
      }, 30000);

    } catch (err) {
      alert('Camera access denied. Please use manual entry below.');
    }
  }

  if (loading) return <View style={styles.centered}><ActivityIndicator size="large" color="#6C63FF" /></View>;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>QR Check-in</Text>
        <Text style={styles.eventName} numberOfLines={1}>{event?.title}</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {['scanner', 'checkedin'].map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab === 'scanner' ? '📷 Scanner' : `✅ Checked In (${checkedIn.length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {activeTab === 'scanner' && (
        <View style={styles.scannerContent}>
          {/* Last Scan Result */}
          {lastScan && (
            <View style={[styles.resultCard, { backgroundColor: lastScan.success ? '#22c55e15' : '#ef444415' }]}>
              <Text style={[styles.resultMessage, { color: lastScan.success ? '#22c55e' : '#ef4444' }]}>
                {lastScan.message}
              </Text>
              {lastScan.name && <Text style={styles.resultName}>{lastScan.name}</Text>}
              {lastScan.role && <Text style={styles.resultRole}>Role: {lastScan.role}</Text>}
            </View>
          )}

          {/* Camera Scanner */}
          <TouchableOpacity style={styles.cameraButton} onPress={startWebScanner}>
            <Text style={styles.cameraIcon}>📷</Text>
            <Text style={styles.cameraButtonText}>Start Camera Scanner</Text>
            <Text style={styles.cameraSubtext}>Works on Chrome/Edge with camera permission</Text>
          </TouchableOpacity>

          {/* Manual Entry */}
          <View style={styles.manualSection}>
            <Text style={styles.manualTitle}>Or enter QR code manually</Text>
            <View style={styles.manualRow}>
              <View style={styles.manualInput}>
                <Text
                  style={styles.manualInputText}
                  onPress={() => {
                    const code = window.prompt('Paste QR code value:');
                    if (code) setManualCode(code);
                  }}
                >
                  {manualCode || 'Tap to enter QR code...'}
                </Text>
              </View>
              <TouchableOpacity style={styles.manualButton} onPress={handleManualEntry}>
                <Text style={styles.manualButtonText}>Check In</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Stats */}
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{checkedIn.length}</Text>
              <Text style={styles.statLabel}>Checked In</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{event?.max_attendees || '∞'}</Text>
              <Text style={styles.statLabel}>Capacity</Text>
            </View>
          </View>
        </View>
      )}

      {activeTab === 'checkedin' && (
        <View style={{ flex: 1, padding: 16 }}>
          {checkedIn.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>👋</Text>
              <Text style={styles.emptyText}>No check-ins yet</Text>
              <Text style={styles.emptySubtext}>Start scanning QR codes!</Text>
            </View>
          ) : (
            checkedIn.map(reg => (
              <View key={reg.id} style={styles.checkinCard}>
                <Text style={styles.checkinName}>#{reg.id.slice(0, 8)}</Text>
                <Text style={styles.checkinRole}>{reg.role}</Text>
              </View>
            ))
          )}
        </View>
      )}
    </View>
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
  scannerContent: { padding: 16 },
  resultCard: { borderRadius: 12, padding: 16, marginBottom: 16 },
  resultMessage: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  resultName: { fontSize: 15, color: '#333', fontWeight: '600' },
  resultRole: { fontSize: 13, color: '#666' },
  cameraButton: {
    backgroundColor: '#1a1a2e', borderRadius: 16,
    padding: 32, alignItems: 'center', marginBottom: 16
  },
  cameraIcon: { fontSize: 48, marginBottom: 12 },
  cameraButtonText: { color: '#fff', fontSize: 16, fontWeight: '700', marginBottom: 4 },
  cameraSubtext: { color: 'rgba(255,255,255,0.6)', fontSize: 12, textAlign: 'center' },
  manualSection: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  manualTitle: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 12 },
  manualRow: { flexDirection: 'row', gap: 8 },
  manualInput: { flex: 1, borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 10, padding: 12, backgroundColor: '#fafafa' },
  manualInputText: { fontSize: 13, color: '#666' },
  manualButton: { backgroundColor: '#6C63FF', borderRadius: 10, paddingHorizontal: 16, justifyContent: 'center' },
  manualButtonText: { color: '#fff', fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: 12 },
  statBox: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 16, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  statValue: { fontSize: 32, fontWeight: '800', color: '#6C63FF' },
  statLabel: { fontSize: 13, color: '#999', marginTop: 4 },
  emptyState: { alignItems: 'center', padding: 48 },
  emptyEmoji: { fontSize: 48, marginBottom: 16 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#333' },
  emptySubtext: { fontSize: 14, color: '#999', marginTop: 8 },
  checkinCard: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  checkinName: { fontSize: 14, fontWeight: '700', color: '#333' },
  checkinRole: { fontSize: 13, color: '#6C63FF', fontWeight: '600' },
});