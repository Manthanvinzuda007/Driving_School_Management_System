import { cn } from '../utils/cn';
import { t } from '../utils/strings';

function getPoint(cx, cy, radius, angle) {
  return {
    x: cx + radius * Math.cos(angle),
    y: cy + radius * Math.sin(angle),
  };
}

export function SkillRadar({ skills = [], size = 340, className = '' }) {
  const maxScore = 5;
  const cx = size / 2;
  const cy = size / 2;
  const maxRadius = size * 0.25;
  const levels = [1, 2, 3, 4, 5];

  if (skills.length === 0) {
    return null;
  }

  const angleStep = (Math.PI * 2) / skills.length;
  const startAngle = -Math.PI / 2;

  const polygonPoints = (radiusScale) =>
    skills
      .map((_, index) => {
        const pt = getPoint(cx, cy, maxRadius * radiusScale, startAngle + index * angleStep);
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      })
      .join(' ');

  const scorePoints = skills
    .map((skill, index) => {
      const ratio = Math.max(0, Math.min(maxScore, Number(skill.score) || 0)) / maxScore;
      const pt = getPoint(cx, cy, maxRadius * ratio, startAngle + index * angleStep);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div
      className={cn('grid grid-cols-1 gap-4 md:grid-cols-[auto,1fr] md:items-center', className)}
    >
      <div className="flex min-w-0 justify-center">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label="Skill radar chart"
          className="h-auto w-full max-w-[340px]"
        >
          {levels.map((level) => (
            <polygon
              key={level}
              points={polygonPoints(level / maxScore)}
              fill="none"
              stroke="var(--color-border)"
              strokeWidth="1"
            />
          ))}

          {skills.map((skill, index) => {
            const angle = startAngle + index * angleStep;
            const cos = Math.cos(angle);
            const outer = getPoint(cx, cy, maxRadius, angle);
            const labelPoint = getPoint(cx, cy, maxRadius + 16, angle);
            const textAnchor = cos > 0.25 ? 'start' : cos < -0.25 ? 'end' : 'middle';
            return (
              <g key={skill.id}>
                <line
                  x1={cx}
                  y1={cy}
                  x2={outer.x}
                  y2={outer.y}
                  stroke="var(--color-border)"
                  strokeWidth="1"
                />
                <text
                  x={labelPoint.x}
                  y={labelPoint.y}
                  textAnchor={textAnchor}
                  dominantBaseline="middle"
                  fill="var(--color-dark-text)"
                  fontSize="11.5"
                  fontWeight="500"
                >
                  {skill.name}
                </text>
              </g>
            );
          })}

          <polygon
            points={scorePoints}
            fill="var(--color-teal-16)"
            stroke="var(--color-teal)"
            strokeWidth="2"
          />

          {skills.map((skill, index) => {
            const ratio = Math.max(0, Math.min(maxScore, Number(skill.score) || 0)) / maxScore;
            const pt = getPoint(cx, cy, maxRadius * ratio, startAngle + index * angleStep);
            const isWeak = skill.critical && skill.score <= 2;
            return (
              <circle
                key={`dot-${skill.id}`}
                cx={pt.x}
                cy={pt.y}
                r="4"
                fill={isWeak ? 'var(--color-red)' : 'var(--color-navy)'}
              />
            );
          })}
        </svg>
      </div>

      <ul className="m-0 flex list-none flex-col gap-2 p-0" aria-label="Skill scores list">
        {skills.map((skill) => {
          const isWeak = skill.critical && skill.score <= 2;
          return (
            <li
              key={`row-${skill.id}`}
              className="flex items-center justify-between gap-3 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-3 py-2"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate text-[15px] font-medium text-[var(--color-dark-text)]">
                  {skill.name}
                </span>
                {skill.critical ? (
                  <span className="rounded-[var(--radius-chip)] border border-[var(--color-border)] bg-[var(--color-white)] px-2 py-0.5 text-[13px] font-semibold text-[var(--color-navy)]">
                    {t('skillRaterCritical')}
                  </span>
                ) : null}
              </div>
              <span
                className={cn(
                  'fg-tabular shrink-0 text-[15px] font-bold',
                  isWeak ? 'text-[var(--color-red)]' : 'text-[var(--color-navy)]',
                )}
              >
                {skill.score} {t('skillRaterOutOf')}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
