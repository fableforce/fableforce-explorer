import { useInspectStore } from '../../stores/inspectStore';
import { useOverlayStore } from '../../stores/overlayStore';
import { useColorStore } from '../../stores/colorStore';

export default function ModeBadge() {
  const { inspecting } = useInspectStore();
  const { activeWorkspace } = useOverlayStore();
  const { eyedropperActive } = useColorStore();

  let label: string;
  let modeClass: string;

  if (eyedropperActive) {
    label = 'Eyedropper';
    modeClass = 'mode-eyedropper';
  } else if (activeWorkspace === 'color') {
    label = 'Color Picker';
    modeClass = 'mode-color-picker';
  } else if (inspecting) {
    label = 'Inspect';
    modeClass = 'mode-inspect';
  } else {
    label = 'Select';
    modeClass = 'mode-select';
  }

  return <span className={`mode-badge ${modeClass}`}>{label}</span>;
}
