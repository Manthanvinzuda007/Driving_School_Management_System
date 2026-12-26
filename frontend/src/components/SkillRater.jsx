import { cn } from '../utils/cn';
import { t } from '../utils/strings';

const SCORE_OPTIONS = [1, 2, 3, 4, 5];

export function SkillRater({ skills = [], onChange, className = '' }) {
  const handleScore = (skillId, score) => {
    const next = skills.map((skill) => (skill.id === skillId ? { ...skill, score } : skill));
    onChange?.(next);
  };

  const handleNote = (skillId, note) => {
    const next = skills.map((skill) => (skill.id === skillId ? { ...skill, note } : skill));
    onChange?.(next);
  };

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {skills.map((skill) => (
        <div
          key={skill.id}
          className="flex flex-col gap-2.5 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] p-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="fg-font-display text-[15px] font-semibold text-[var(--color-navy)]">
              {skill.name}
            </span>
            <span className="fg-tabular text-[13px] font-medium text-[var(--color-muted)]">
              {t('skillRaterScoreLabel')}: {skill.score} {t('skillRaterOutOf')}
            </span>
          </div>

          <div
            role="radiogroup"
            aria-label={`${skill.name} score`}
            className="grid grid-cols-5 gap-2"
          >
            {SCORE_OPTIONS.map((value) => {
              const selected = skill.score === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handleScore(skill.id, value)}
                  className={cn(
                    'fg-transition fg-tabular min-h-[48px] cursor-pointer rounded-[var(--radius-input)] border text-[17px] font-bold',
                    selected
                      ? value <= 2
                        ? 'border-[var(--color-red)] bg-[var(--color-red)] text-[var(--color-white)]'
                        : value === 3
                          ? 'border-[var(--color-amber)] bg-[var(--color-amber)] text-[var(--color-navy)]'
                          : 'border-[var(--color-teal)] bg-[var(--color-teal)] text-[var(--color-navy)]'
                      : 'border-[var(--color-border)] bg-[var(--color-white)] text-[var(--color-navy)] hover:border-[var(--color-navy)]',
                  )}
                >
                  {value}
                </button>
              );
            })}
          </div>

          <label className="fg-sr-only" htmlFor={`skill-note-${skill.id}`}>
            {skill.name} note
          </label>
          <input
            id={`skill-note-${skill.id}`}
            type="text"
            value={skill.note ?? ''}
            onChange={(event) => handleNote(skill.id, event.target.value)}
            placeholder={t('skillRaterNotePlaceholder')}
            className="min-h-[44px] w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-white)] px-3.5 py-2 text-[15px] text-[var(--color-dark-text)] placeholder:text-[var(--color-muted-soft)]"
          />
        </div>
      ))}
    </div>
  );
}
