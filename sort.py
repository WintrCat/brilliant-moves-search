import csv
import matplotlib.pyplot as plt
from collections import Counter
import math

input_file = "brilliants.csv"
output_file = "sorted_brilliants.csv"

with open(input_file, "r") as file:
    reader = csv.DictReader(file)
    data = list(reader)

data_sorted = sorted(data,
    key=lambda row: float(row["score"]),
    reverse=True
)

with open(output_file, "w", newline="") as file:
    fieldnames = ["fen", "san", "site", "pieces", "score"]
    writer = csv.DictWriter(file, fieldnames=fieldnames)
    
    writer.writeheader()
    writer.writerows(data_sorted)

# Create bar graph showing distribution of scores
scores = [float(row["score"]) for row in data]
score_counts = Counter(scores)

# Sort by score value
sorted_scores = sorted(score_counts.items())
score_values = [math.floor(s[0]) for s in sorted_scores]
counts = [s[1] for s in sorted_scores]

# Create the bar graph
plt.figure(figsize=(18, 6))
plt.bar(score_values, counts)
plt.xlabel("Score", fontsize=12)
plt.ylabel("Number of Positions", fontsize=12)
plt.title("Distribution of Brilliancy Scores", fontsize=14)
plt.grid(axis="y", alpha=0.3)
plt.xticks(score_values, rotation=45)

# Save the graph
plt.savefig("score_distribution.png", dpi=300, bbox_inches="tight")
plt.close()