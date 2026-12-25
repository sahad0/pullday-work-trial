import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { TextField } from '@/components/TextField';

import { ActionResult } from './ActionResult';
import { Section } from './Section';
import type { ServerUrl } from './useServerUrl';

type Props = { server: ServerUrl; disabled: boolean };

export function ServerSection({ server, disabled }: Props) {
  return (
    <Section
      title="Server"
      note="Changing it signs you out and deletes everything this app saved on this phone."
    >
      <TextField
        testID="dev-server-url"
        label="Server URL"
        value={server.text}
        onChangeText={server.setText}
        error={server.error}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        returnKeyType="done"
      />
      <Button
        testID="dev-server-apply"
        variant="secondary"
        label="Use this server"
        disabled={disabled || server.isCurrent}
        onPress={server.apply}
      />
      <Button
        testID="dev-server-default"
        variant="secondary"
        label="Back to default"
        disabled={disabled || server.isDefault}
        onPress={server.backToDefault}
      />
      <ActionResult
        section="server"
        done={server.changed ? 'Done. Close the menu and sign in.' : undefined}
      />
      <ConfirmSheet
        visible={server.isAsking}
        title="Change server?"
        message="Signs you out and deletes everything this app saved on this phone, also a finish not sent yet and your settings."
        confirmLabel="Change"
        confirmTestID="dev-server-confirm"
        onConfirm={server.confirm}
        onCancel={server.cancel}
      />
    </Section>
  );
}
