import { useState, useEffect } from 'react';
import axios from 'axios';
import './EventCard.scss';
import { useParams, useNavigate } from 'react-router-dom';

const EventCard = () => {
  const navigate = useNavigate();
  const [userDetails, setUserDetails] = useState(null);
  const [SavedEvents, setSavedEvents] = useState([]);

  useEffect(() => {
    const storedUserDetails = localStorage.getItem('userDetails');
    if (storedUserDetails) {
      setUserDetails(JSON.parse(storedUserDetails));
    }
  }, []);

  useEffect(() => {
    setSavedEvents(
      userDetails && userDetails.SavedEvents ? userDetails.SavedEvents : []
    );
  }, [userDetails]);

  let { eventName } = useParams();
  eventName = decodeURIComponent(eventName);

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        setLoading(true);
        const response = await axios.post('http://localhost:8080/getEvent', {
          EventName: eventName,
        });
        setEvent(response.data.events);
      } catch (err) {
        setError('Failed to fetch event details');
        console.error('Error fetching event:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [eventName]);

  const handleSaveToggle = async () => {
    if (!userDetails || !event) return;

    const isAlreadySaved = SavedEvents.includes(event.EventName);
    let updatedSavedEvents;

    if (isAlreadySaved) {
      updatedSavedEvents = SavedEvents.filter((ev) => ev !== event.EventName);
    } else {
      updatedSavedEvents = [...SavedEvents, event.EventName];
    }

    const updatedUserDetails = {
      ...userDetails,
      SavedEvents: updatedSavedEvents,
    };

    try {
      const response = await axios.post(
        'http://localhost:8080/update',
        updatedUserDetails
      );

      if (response.status === 200) {
        localStorage.setItem('userDetails', JSON.stringify(updatedUserDetails));
        setUserDetails(updatedUserDetails);
      }
    } catch (error) {
      console.error('Error updating saved events:', error);
    }
  };

  // ✅ FIXED handleApply that works even if AppliedEvents doesn't exist yet
  const handleApply = async () => {
    if (!userDetails || !event) return;

    // Ensure AppliedEvents and SavedEvents exist
    const appliedEvents = userDetails.AppliedEvents || [];
    const savedEvents = userDetails.SavedEvents || [];

    // Add event if not already applied
    const updatedAppliedEvents = appliedEvents.includes(event.EventName)
      ? appliedEvents
      : [...appliedEvents, event.EventName];

    // Remove it from SavedEvents if it exists
    const updatedSavedEvents = savedEvents.filter(
      (ev) => ev !== event.EventName
    );

    const updatedUserDetails = {
      ...userDetails,
      AppliedEvents: updatedAppliedEvents,
      SavedEvents: updatedSavedEvents,
    };

    try {
      // Send minimal data to backend (email + event name)
      console.log('Applying for event:', event.EventName);
      console.log('User email:', userDetails.userName);
      const response = await axios.post('http://localhost:8080/apply', {
        userName: userDetails.userName,
        EventName: event.EventName,
      });

      if (response.status === 200) {
        localStorage.setItem('userDetails', JSON.stringify(updatedUserDetails));
        setUserDetails(updatedUserDetails);
        navigate('/dashboard');
      }
    } catch (error) {
      console.error('Error applying for event:', error);
    }
  };

  if (loading) {
    return (
      <div className="custom-loading">
        <div className="spinner" />
        <p>Loading event details...</p>
      </div>
    );
  }

  if (error) return <div>{error}</div>;
  if (!event) return <div>No event found</div>;

  return (
    <div className="eventCard_wrap">
      <div className="event-card">
        <img
          src={`https://dummyimage.com/800x300/cccccc/000000&text=${encodeURIComponent(
            event?.EventName || 'No Name'
          )}`}
          alt={event?.EventName || 'No Name'}
          className="event-image"
        />

        <div className="event-details">
          <h1>{event.EventName}</h1>
          <p className="host-role">Hosted by: {event.Host_Role}</p>
          <p className="description">{event.Description}</p>
          <div className="skills">
            {event.skills.map((skill, index) => (
              <span key={index} className="skill">
                {skill}
              </span>
            ))}
          </div>

          <div className="accountSession">
            <a
              href={event.link}
              className="link"
              target="_blank"
              rel="noopener noreferrer"
            >
              Learn More
            </a>
            <button onClick={handleSaveToggle}>
              {SavedEvents.includes(event.EventName) ? 'Unsave' : 'Save'}
            </button>
            <button onClick={handleApply}>Apply</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventCard;
