import React, { useMemo, useRef, useEffect } from 'react';
import { Box, Typography, IconButton } from '@mui/material';
import { Visibility, ChevronRight } from '@mui/icons-material';

const MonthSelector = ({ selectedMonth, onMonthChange, onVisualize }) => {
  const scrollRef = useRef(null);
  
  const months = useMemo(() => {
    const result = [];
    const now = new Date();
    
    // Generate exactly 37 months (24 past + current + 12 future)
    for (let i = -24; i <= 12; i++) {
      const year = now.getFullYear();
      const month = now.getMonth() + i;
      const date = new Date(year, month, 1);
      
      result.push({
        value: date.toISOString().slice(0, 7),
        label: date.toLocaleDateString('en-US', { month: 'short' }),
        year: date.getFullYear(),
        month: date.getMonth()
      });
    }
    
    return result;
  }, []);

  const scroll = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: 200, behavior: 'smooth' });
    }
  };

  // Auto-scroll to center the selected month on mount
  useEffect(() => {
    if (scrollRef.current && months.length > 0) {
      const selectedIndex = months.findIndex(m => m.value === selectedMonth);
      if (selectedIndex !== -1) {
        setTimeout(() => {
          const monthElements = scrollRef.current.children;
          if (monthElements[selectedIndex]) {
            const selectedElement = monthElements[selectedIndex];
            const containerWidth = scrollRef.current.clientWidth;
            const elementLeft = selectedElement.offsetLeft;
            const elementWidth = selectedElement.offsetWidth;
            const scrollPosition = elementLeft - (containerWidth / 2) + (elementWidth / 2);
            scrollRef.current.scrollLeft = Math.max(0, scrollPosition);
          }
        }, 100);
      }
    }
  }, [months, selectedMonth]);

  return (
    <Box sx={{ 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'space-between',
      p: 2,
      border: '2px solid #000',
      mb: 2,
      height: '80px'
    }}>
      <Box sx={{ display: 'flex', flex: 1, alignItems: 'center', overflow: 'hidden' }}>
        <Box 
          ref={scrollRef}
          onWheel={(e) => {
            e.preventDefault();
            scrollRef.current.scrollLeft += e.deltaY;
          }}
          sx={{ 
            display: 'flex',
            overflowX: 'auto',
            overflowY: 'hidden',
            scrollbarWidth: 'none',
            '&::-webkit-scrollbar': { display: 'none' },
            flex: 1,
            mr: 2,
            alignItems: 'flex-end',
            pb: 1
          }}
        >
          {months.map((month) => (
            <Box key={month.value} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mr: 1, flexShrink: 0 }}>
              {month.month === 0 && (
                <Typography variant="body2" sx={{ mb: 1, fontWeight: 'bold', height: '20px' }}>
                  {month.year}
                </Typography>
              )}
              {month.month !== 0 && <Box sx={{ height: '20px', mb: 1 }} />}
              <Box
                onClick={() => onMonthChange(month.value)}
                sx={{
                  px: 1.5,
                  py: 0.5,
                  cursor: 'pointer',
                  borderRadius: 1,
                  backgroundColor: month.value === selectedMonth ? '#9c27b0' : 'transparent',
                  color: month.value === selectedMonth ? 'white' : 'black',
                  '&:hover': {
                    backgroundColor: month.value === selectedMonth ? '#9c27b0' : '#f5f5f5'
                  },
                  minWidth: '35px',
                  textAlign: 'center'
                }}
              >
                <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                  {month.label}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>
        
        <IconButton onClick={scroll}>
          <ChevronRight />
        </IconButton>
      </Box>
      
      <IconButton onClick={onVisualize} size="large">
        <Visibility fontSize="large" />
      </IconButton>
    </Box>
  );
};

export default MonthSelector;