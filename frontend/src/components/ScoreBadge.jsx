export const ScoreBadge = ({ score, marksCount }) => {
  if (marksCount === 0) {
    return <span className="score-badge score-none">No marks</span>;
  }

  const value = Number(score ?? 0);
  let levelClass = 'score-low';
  if (value >= 85) {
    levelClass = 'score-high';
  } else if (value >= 70) {
    levelClass = 'score-mid';
  }

  return <span className={`score-badge ${levelClass}`}>{value.toFixed(1)}%</span>;
};
