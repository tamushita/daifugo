import { RuleConfig } from '@shared/types';
import { socket } from '../socket/socketClient';

interface Props {
  rules: RuleConfig;
  isHost: boolean;
}

const FIXED_RULES: { key: keyof RuleConfig; label: string; desc: string }[] = [
  { key: 'revolution', label: '革命', desc: '4枚同ランクで強弱逆転' },
  { key: 'suitLock', label: '縛り', desc: '同スート連続でスート縛り発動' },
  { key: 'joker', label: 'ジョーカー', desc: '最強・スペード3で返せる' },
];

const OPTIONAL_RULES: { key: keyof RuleConfig; label: string; desc: string }[] = [
  { key: 'eightCut', label: '8切り', desc: '8を出すと場が流れる' },
  { key: 'fiveSkip', label: '5飛ばし', desc: '5を出すと次のプレイヤーをスキップ' },
  { key: 'sevenPass', label: '7渡し', desc: '7の枚数分、手札を次のプレイヤーに渡す' },
  { key: 'nineNineCar', label: '9・9車', desc: '9を2枚出すと場が流れる' },
  { key: 'jackBack', label: 'Jバック', desc: 'Jを出すと強弱逆転（革命と独立）' },
  { key: 'tenDiscard', label: '10捨て', desc: '10の枚数分、手札を捨てられる' },
  { key: 'forbiddenWin', label: '禁止上がり', desc: '7・8・10・2・ジョーカー・9-9車・革命中の3で上がると最下位' },
  { key: 'spade3ClearsOnJoker', label: 'スペ3返し', desc: 'ジョーカーに対しスペード3を出すと場が流れる' },
];

function Toggle({ on, disabled, onChange }: { on: boolean; disabled?: boolean; onChange?: () => void }) {
  return (
    <button
      onClick={onChange}
      disabled={disabled}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
        on ? 'bg-green-500' : 'bg-gray-500'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
          on ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

export default function RuleSettings({ rules, isHost }: Props) {
  const handleToggle = (key: keyof RuleConfig) => {
    if (!isHost) return;
    socket.emit('update_rules', { [key]: !rules[key] });
  };

  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-white">ルール設定</h3>
        {!isHost && <span className="text-xs text-white/40">閲覧のみ</span>}
      </div>

      {/* 固定ルール */}
      <div className="space-y-2 mb-3">
        {FIXED_RULES.map(({ key, label, desc }) => (
          <div key={key} className="flex items-center justify-between py-1.5">
            <div>
              <span className="text-white/90 text-sm font-medium">{label}</span>
              <span className="text-white/40 text-xs ml-2">{desc}</span>
            </div>
            <div className="flex items-center gap-2">
              <Toggle on disabled />
              <span className="text-white/30 text-xs">固定</span>
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-white/10 my-2" />

      {/* 選択可能ルール */}
      <div className="space-y-2">
        {OPTIONAL_RULES.map(({ key, label, desc }) => (
          <div key={key} className="flex items-center justify-between py-1.5">
            <div>
              <span className="text-white/90 text-sm font-medium">{label}</span>
              <span className="text-white/40 text-xs ml-2">{desc}</span>
            </div>
            <Toggle
              on={rules[key] as boolean}
              disabled={!isHost}
              onChange={() => handleToggle(key)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
