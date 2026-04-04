import { motion } from 'framer-motion';
import { Clock, ArrowRight } from 'lucide-react';
import { mockTasks, formatINR } from '@/lib/mock-data';

const stageColors: Record<string, string> = {
  scripting: 'bg-primary/20 text-primary',
  editing: 'bg-warning/20 text-warning',
  review: 'bg-accent/20 text-accent',
  live: 'bg-success/20 text-success',
};

const stageLabels: Record<string, string> = {
  scripting: '📝 Scripting',
  editing: '✂️ Editing',
  review: '👁️ Review',
  live: '🚀 Live',
};

export default function TaskWall() {
  return (
    <div className="space-y-3">
      <h2 className="font-heading font-semibold text-lg">Task Wall</h2>
      <div className="space-y-2">
        {mockTasks.map((task, i) => (
          <motion.div
            key={task.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}
            className="glass-card p-4 flex items-center gap-4 group hover:border-primary/30 transition-colors cursor-pointer"
          >
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm truncate">{task.campaignTitle}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{task.brandName}</p>
            </div>
            <span className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-medium ${stageColors[task.stage]}`}>
              {stageLabels[task.stage]}
            </span>
            <div className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground shrink-0">
              <Clock className="w-3 h-3" />
              {new Date(task.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
            </div>
            <span className="text-sm font-heading font-semibold shrink-0">{formatINR(task.payout)}</span>
            <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
          </motion.div>
        ))}
      </div>
    </div>
  );
}
