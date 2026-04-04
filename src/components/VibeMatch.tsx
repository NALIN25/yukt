import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';

interface Creator {
  name: string;
  avatar: string;
  niche: string;
  vibeScore: number;
  matchPercentage: number;
}

const mockCreators: Creator[] = [
  { name: 'Priya Sharma', avatar: '👩🏽', niche: 'Beauty & Skincare', vibeScore: 92, matchPercentage: 95 },
  { name: 'Arjun Patel', avatar: '👨🏽', niche: 'Food & Lifestyle', vibeScore: 88, matchPercentage: 82 },
  { name: 'Zara Khan', avatar: '👩🏽', niche: 'Fashion & Streetwear', vibeScore: 85, matchPercentage: 78 },
  { name: 'Ravi Kumar', avatar: '👨🏾', niche: 'Tech Reviews', vibeScore: 90, matchPercentage: 65 },
  { name: 'Meera Joshi', avatar: '👩🏾', niche: 'Fitness & Wellness', vibeScore: 79, matchPercentage: 58 },
];

export default function VibeMatch() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-accent" />
        <h3 className="font-heading font-semibold text-lg">Vibe Match — Creator Fit</h3>
      </div>
      <p className="text-sm text-muted-foreground">
        How well each creator's niche aligns with your brand category.
      </p>
      <div className="space-y-3">
        {mockCreators.map((creator, idx) => (
          <motion.div
            key={creator.name}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.08 }}
            className="glass-card p-4 flex items-center gap-4"
          >
            <div className="text-2xl">{creator.avatar}</div>
            <div className="flex-1 min-w-0">
              <p className="font-heading font-semibold text-sm">{creator.name}</p>
              <p className="text-xs text-muted-foreground">{creator.niche}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Vibe</p>
                <p className="font-heading font-bold text-sm">{creator.vibeScore}</p>
              </div>
              <div className="w-16 h-16 relative">
                <svg width={64} height={64} className="-rotate-90">
                  <circle cx={32} cy={32} r={26} fill="none" stroke="hsl(var(--muted))" strokeWidth={5} />
                  <motion.circle
                    cx={32} cy={32} r={26} fill="none"
                    stroke={creator.matchPercentage >= 75 ? 'hsl(var(--success))' : creator.matchPercentage >= 50 ? 'hsl(var(--warning))' : 'hsl(var(--destructive))'}
                    strokeWidth={5}
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 26}
                    initial={{ strokeDashoffset: 2 * Math.PI * 26 }}
                    animate={{ strokeDashoffset: 2 * Math.PI * 26 * (1 - creator.matchPercentage / 100) }}
                    transition={{ duration: 1, delay: idx * 0.1 }}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="font-heading text-xs font-bold">{creator.matchPercentage}%</span>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
