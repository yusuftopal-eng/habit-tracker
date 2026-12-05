/** Alert.alert has no buttons on web, so the browser dialog is used instead. */
export function confirm(title: string, message: string, _action: string): Promise<boolean> {
  return Promise.resolve(window.confirm(`${title}\n\n${message}`));
}
