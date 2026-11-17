-- Sample content so the site looks complete on first run. Replace it in the admin UI.
INSERT INTO settings (id, shows_enabled, tagline, intro, story, genres, requirements, phone, email)
VALUES (1, 0,
  'We play the songs you know, the way you''ve never heard them.',
  'Crooked Sink is a four-piece rock and metal cover band from Ghent: vocals, guitar, bass and drums. We take the anthems you love and bend them into something fresh, loud and a little bit crooked. Weddings, festivals, pubs: if there is a stage, we are in.',
  'Our name comes from a Ghent saying, "ne scheve lavabo", a sink that hangs a little crooked. That is us: nothing we play ever comes out quite straight. Four friends, one shared playlist and a habit of rearranging everything. Sample text: replace it in the admin.',
  'Rock covers, Metal covers, 90s Alternative, Singalong anthems',
  'Stage size: at least 5 x 4 m, Sound check: 90 minutes before doors, Power: 2 separate 16A circuits, Parking: space for one van near the stage',
  '+32 400 00 00 00', 'booking@crookedsink.be');
UPDATE settings SET instagram_url = 'https://instagram.com/', tiktok_url = 'https://tiktok.com/',
  youtube_url = 'https://youtube.com/', spotify_url = 'https://open.spotify.com/' WHERE id = 1;

INSERT INTO members (position, name, role, bio) VALUES
  (1, 'Stefanie', 'Lead vocals', 'Screams like a banshee, sings like an angel.'),
  (2, 'Frederik', 'Guitar', 'Owns more pedals than shoes.'),
  (3, 'Maarten', 'Bass', 'The quiet one until the soundcheck starts.'),
  (4, 'Sam', 'Drums', 'Has broken three kick pedals and counting.');

INSERT INTO tracks (position, title, original_artist, our_version, note) VALUES
  (1, 'Seven Nation Army', 'The White Stripes', 'Full band, half-time stomp', 'The one we get the most requests for.'),
  (2, 'Zombie', 'The Cranberries', 'Heavy and haunting', 'Our softest song is also our loudest.'),
  (3, 'Paranoid', 'Black Sabbath', 'A bit faster, a lot sillier', 'Three chords, zero mercy.'),
  (4, 'Enter Sandman', 'Metallica', 'Lena takes the mic and the riff', 'Lights down, volume up.'),
  (5, 'Back in Black', 'AC/DC', 'Swung and sweaty', 'Dancefloor starter.');

INSERT INTO slides (position, alt) VALUES (1, 'Crooked Sink live, shot 1'), (2, 'Crooked Sink live, shot 2'), (3, 'Crooked Sink live, shot 3');

INSERT INTO poll_options (position, label) VALUES
  (1, 'Smells Like Teen Spirit'), (2, 'Livin'' on a Prayer'), (3, 'Master of Puppets'), (4, 'Highway to Hell');

INSERT INTO shows (date, venue, city, tickets_url) VALUES
  (strftime('%Y-%m-%dT20:00', 'now', '+21 days'), 'De Zwarte Kat', 'Ghent', 'https://example.com/tickets'),
  (strftime('%Y-%m-%dT20:00', 'now', '+45 days'), 'Café Het Hoekske', 'Leuven', ''),
  (strftime('%Y-%m-%dT20:00', 'now', '-30 days'), 'Kinky Star', 'Ghent', ''),
  (strftime('%Y-%m-%dT20:00', 'now', '-90 days'), 'De Muze', 'Bruges', ''),
  (strftime('%Y-%m-%dT20:00', 'now', '-120 days'), 'Zomerbar', 'Ostend', ''),
  (strftime('%Y-%m-%dT20:00', 'now', '-180 days'), 'Den Hopsack', 'Mechelen', '');
