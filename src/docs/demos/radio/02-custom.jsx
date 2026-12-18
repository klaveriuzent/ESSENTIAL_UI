/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian radio: root, control (lingkarannya), indicator (titik), label. Di Radio.Group, classNames.item berlaku untuk setiap pilihan. Gaya tombol bisa dibuat padat dengan buttonStyle="solid".
 * description.en: classNames and styles style the radio parts: root, control (the circle), indicator (the dot), label. In Radio.Group, classNames.item applies to every option. The button style can be filled with buttonStyle="solid".
 */
import { Radio } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-col gap-5">
      <Radio.Group
        aria-label="Priority"
        defaultValue="normal"
        options={[
          { label: 'Normal', value: 'normal' },
          { label: 'Urgent', value: 'urgent' },
        ]}
        classNames={{ item: 'rounded-md px-2 py-1 hover:bg-black/[0.04] dark:hover:bg-white/[0.06]' }}
      />
      <Radio.Group aria-label="Period" defaultValue="week" optionType="button" buttonStyle="solid" classNames={{ item: 'px-5' }}>
        <Radio.Button value="day">Day</Radio.Button>
        <Radio.Button value="week">Week</Radio.Button>
        <Radio.Button value="month">Month</Radio.Button>
      </Radio.Group>
      <Radio defaultChecked classNames={{ control: 'size-5', indicator: 'size-2' }} styles={{ label: { fontWeight: 600 } }}>
        Bigger circle
      </Radio>
    </div>
  );
}
