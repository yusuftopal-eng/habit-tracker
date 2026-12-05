import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { Button, Card, Chip, Screen, T } from '@/components/ui';
import { isBackupError, toBackup } from '@/domain/backup';
import { useTheme } from '@/hooks/use-theme';
import { useToday } from '@/hooks/use-today';
import { confirm } from '@/lib/confirm';
import { shareTextFile } from '@/lib/share-file';
import { useHabits } from '@/store/habit-store';

const HOURS = [0, 2, 3, 4, 5];

export default function SettingsScreen() {
  const c = useTheme();
  const today = useToday();
  const { habits, log, settings, setDayStartHour, importBackup, loadDemo, reset, setArchived, deleteHabit } =
    useHabits();
  const [importText, setImportText] = useState('');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const archived = habits.filter((h) => h.archived);

  const exportBackup = async () => {
    try {
      await shareTextFile(`aliskanliklar-${today}.json`, toBackup(habits, log, settings), 'application/json');
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    }
  };

  const doImport = async () => {
    if (
      !(await confirm(
        'Yedek yüklensin mi?',
        'Mevcut tüm alışkanlıklar ve kayıtlar yedektekilerle değiştirilecek.',
        'Yükle',
      ))
    )
      return;
    try {
      importBackup(importText);
      setImportText('');
      setMessage({ ok: true, text: 'Yedek yüklendi.' });
    } catch (e) {
      setMessage({ ok: false, text: isBackupError(e) ? e.message : 'Yedek okunamadı.' });
    }
  };

  return (
    <Screen>
      <T variant="title">Ayarlar</T>

      <Card>
        <T variant="heading">Gün kaçta bitsin?</T>
        <T variant="small" tone="secondary">
          Gece geç yatıyorsan 01:30&apos;da işaretlediğin alışkanlık önceki güne sayılsın.
        </T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {HOURS.map((h) => (
            <Chip
              key={h}
              label={h === 0 ? 'Gece yarısı' : `${String(h).padStart(2, '0')}:00`}
              selected={settings.dayStartHour === h}
              onPress={() => setDayStartHour(h)}
            />
          ))}
        </View>
      </Card>

      <Card>
        <T variant="heading">Yedekleme</T>
        <T variant="small" tone="secondary">
          Veriler yalnızca bu cihazda tutulur. Yedeği dosya olarak kaydet; geri yüklemek için içeriğini aşağı yapıştır.
        </T>
        <Button label="Yedeği dışa aktar (.json)" icon="download-outline" kind="secondary" onPress={exportBackup} />
        <TextInput
          value={importText}
          onChangeText={setImportText}
          placeholder="Yedek dosyasının içeriğini buraya yapıştır"
          placeholderTextColor={c.textSecondary}
          multiline
          accessibilityLabel="Yedek içeriği"
          style={{
            minHeight: 70,
            borderWidth: 1,
            borderColor: c.border,
            borderRadius: 12,
            padding: 10,
            color: c.text,
            fontSize: 13,
          }}
        />
        <Button
          label="Yedeği yükle"
          icon="cloud-upload-outline"
          kind="secondary"
          disabled={!importText.trim()}
          onPress={doImport}
        />
        {message && (
          <T variant="small" tone={message.ok ? 'income' : 'expense'}>
            {message.text}
          </T>
        )}
      </Card>

      {archived.length > 0 && (
        <Card>
          <T variant="heading">Arşiv</T>
          {archived.map((h) => (
            <View key={h.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Text style={{ fontSize: 20 }}>{h.emoji}</Text>
              <T style={{ flex: 1 }} numberOfLines={1}>
                {h.name}
              </T>
              <Chip label="Geri al" selected={false} onPress={() => setArchived(h.id, false)} />
              <Chip
                label="Sil"
                selected={false}
                onPress={async () => {
                  if (await confirm('Kalıcı olarak silinsin mi?', `${h.name} ve tüm geçmişi silinecek.`, 'Sil'))
                    deleteHabit(h.id);
                }}
              />
            </View>
          ))}
        </Card>
      )}

      <Card>
        <T variant="heading">Veri</T>
        <Button
          label="Örnek verileri yükle"
          kind="secondary"
          onPress={async () => {
            if (
              habits.length === 0 ||
              (await confirm('Örnek veriler yüklensin mi?', 'Mevcut veriler silinecek.', 'Yükle'))
            )
              loadDemo();
          }}
        />
        <Button
          label="Tüm verileri sil"
          kind="danger"
          icon="trash-outline"
          onPress={async () => {
            if (
              await confirm('Her şey silinsin mi?', 'Bu işlem geri alınamaz. Önce yedek almak isteyebilirsin.', 'Sil')
            )
              reset();
          }}
        />
      </Card>
    </Screen>
  );
}
