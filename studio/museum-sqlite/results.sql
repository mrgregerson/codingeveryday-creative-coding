SELECT exhibits.name, COUNT(votes.id) AS total
FROM exhibits
LEFT JOIN votes ON votes.exhibit_id = exhibits.id
GROUP BY exhibits.id, exhibits.name
ORDER BY total DESC, exhibits.name;
