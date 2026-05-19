import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, MapPin, Lock, ArrowRight, Star, Heart, Crown } from 'lucide-react';
import { formatDate, formatCurrency, getImageUrl } from '../lib/utils';
import { useManagement } from '../contexts/ManagementContext';
import { useAuth } from '../contexts/AuthContext';

import { getFallbackImage } from '../lib/imageSync';

interface EventCardProps {
  id: string;
  title: string;
  date: string;
  image: string;
  location?: string;
  price?: string | number;
  category?: string;
  isPremium?: boolean;
  variant?: 'compact' | 'featured' | 'grid';
  key?: string | number;
}

export default function EventCard({ 
  id, 
  title = 'Untitled Event', 
  date = '', 
  image = '', 
  location = 'Global', 
  price = 0, 
  category = 'General', 
  isPremium = false, 
  variant = 'grid' 
}: EventCardProps) {
  const { toggleFavorite, isFavorited } = useManagement();
  const { user } = useAuth();
  
  if (!id) return null;

  const favorited = typeof isFavorited === 'function' ? isFavorited(id) : false;

  const handleToggleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return;
    
    await toggleFavorite(id);
  };

  const FavoriteButton = () => (
    <button 
      onClick={handleToggleFavorite}
      className={`p-2 rounded-xl backdrop-blur-md transition-all active:scale-90 shadow-lg border ${
        favorited 
          ? 'bg-rose-500 text-white border-rose-500 shadow-rose-500/20' 
          : 'bg-white/90 dark:bg-slate-900/90 text-slate-400 border-slate-200 dark:border-slate-800 hover:text-rose-500'
      }`}
    >
      <Heart className={`w-3.5 h-3.5 ${favorited ? 'fill-current' : ''}`} />
    </button>
  );

  if (variant === 'compact') {
    return (
      <Link 
        to={`/event/${id}`} 
        className="flex items-center bg-white dark:bg-slate-900 rounded-[2rem] p-3 border border-slate-100 dark:border-slate-800 gap-4 active:scale-[0.98] transition-all hover:border-indigo-400 group relative overflow-hidden"
      >
        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden flex-none border border-slate-100 dark:border-slate-800 relative">
          <img 
            src={getImageUrl(image, category)} 
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" 
            alt={title}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = getImageUrl(null, category);
            }}
          />
          {isPremium && (
            <div className="absolute top-1 right-1 p-1 bg-amber-400 rounded-lg shadow-lg">
              <Crown className="w-2.5 h-2.5 text-amber-900" />
            </div>
          )}
        </div>
        <div className="flex flex-col justify-center flex-1 min-w-0 py-0.5">
          <h4 className="font-black text-slate-900 dark:text-white leading-[1.1] mb-2 uppercase italic text-xs sm:text-sm line-clamp-2 group-hover:text-indigo-600 transition-colors">
            {title}
          </h4>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 opacity-60">
             <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-indigo-600 shrink-0">
               <Calendar className="h-3 w-3" />
               <span className="whitespace-nowrap">{date}</span>
             </div>
             <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-slate-400 min-w-0">
                <MapPin className="h-3 w-3 shrink-0" />
                <span className="truncate">{location}</span>
             </div>
          </div>
        </div>
        <div className="pr-2 flex flex-col items-end gap-2">
           {user && <FavoriteButton />}
           {price && (
             <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400">
               {typeof price === 'number' ? formatCurrency(price) : price}
             </span>
           )}
        </div>
      </Link>
    );
  }

  if (variant === 'featured') {
    return (
      <Link to={`/event/${id}`} className="block relative h-[350px] sm:h-[500px] w-full rounded-[3rem] overflow-hidden group shadow-2xl">
        <motion.img 
          whileHover={{ scale: 1.05 }}
          transition={{ duration: 1.5, ease: [0.33, 1, 0.68, 1] }}
          src={getImageUrl(image, category)} 
          className="w-full h-full object-cover" 
          alt={title} 
          onError={(e: any) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = getImageUrl(null, category);
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/60 to-transparent"></div>
        <div className="absolute top-8 right-8 z-10 flex gap-3">
           {user && <FavoriteButton />}
        </div>
        <div className="absolute bottom-0 left-0 right-0 p-8 sm:p-16">
          <div className="flex flex-wrap gap-2 mb-6">
            {category && (
              <span className="px-5 py-2 bg-white/10 backdrop-blur-xl text-white border border-white/20 rounded-full text-[9px] font-black uppercase tracking-[0.25em]">
                {category}
              </span>
            )}
            {isPremium && (
              <span className="px-5 py-2 bg-amber-400 text-slate-900 rounded-full text-[9px] font-black uppercase tracking-[0.25em] flex items-center gap-2">
                <Crown className="w-3.5 h-3.5" />
                Elite Access
              </span>
            )}
          </div>
          <h2 className="text-3xl sm:text-6xl font-display font-black text-white leading-[0.95] uppercase italic mb-8 max-w-3xl line-clamp-2 tracking-tighter">
            {title}
          </h2>
          <div className="flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-10 text-white/80">
            <div className="flex items-center gap-3 text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] shrink-0">
              <div className="p-2.5 bg-white/10 rounded-xl backdrop-blur-md shrink-0">
                 <Calendar className="w-4 h-4 text-white" />
              </div>
              <div className="flex flex-col">
                 <span className="text-white/40 text-[8px] whitespace-nowrap">Date & Time</span>
                 <span className="whitespace-nowrap">{date}</span>
              </div>
            </div>
            {location && (
              <div className="flex items-center gap-3 text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] min-w-0">
                <div className="p-2.5 bg-white/10 rounded-xl backdrop-blur-md shrink-0">
                   <MapPin className="w-4 h-4 text-white" />
                </div>
                <div className="flex flex-col min-w-0 pr-4">
                   <span className="text-white/40 text-[8px] whitespace-nowrap">Location</span>
                   <span className="truncate">{location}</span>
                </div>
              </div>
            )}
            <div className="hidden sm:flex items-center gap-4 bg-white/10 hover:bg-white text-white hover:text-slate-900 px-8 py-4 rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] backdrop-blur-xl transition-all cursor-pointer group/pass">
              <span>Secure Pass</span>
              <ArrowRight className="w-4 h-4 group-hover/pass:translate-x-2 transition-transform" />
            </div>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link to={`/event/${id}`} className="group active:scale-[0.98] transition-all block h-full">
      <div className="bg-white dark:bg-slate-900/50 rounded-[2.5rem] h-full flex flex-col border border-slate-100 dark:border-slate-800/50 hover:border-indigo-500/50 overflow-hidden shadow-xl hover:shadow-indigo-500/10 transition-all duration-500">
        <div className="aspect-[4/5] relative overflow-hidden m-2 rounded-[2rem]">
          <motion.img 
            whileHover={{ scale: 1.1 }}
            transition={{ duration: 1.2, ease: [0.33, 1, 0.68, 1] }}
            src={getImageUrl(image, category)} 
            className="w-full h-full object-cover"
            alt={title}
            onError={(e: any) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = getImageUrl(null, category);
            }}
          />
          
          {/* Subtle Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-500"></div>

          <div className="absolute top-4 right-4 flex gap-2 z-10">
            {user && <FavoriteButton />}
          </div>

          <div className="absolute bottom-4 left-4 right-4 flex flex-col gap-2 z-10">
            <div className="flex flex-wrap gap-2">
              {isPremium && (
                <div className="w-fit bg-amber-400 text-amber-900 px-3 py-1 rounded-xl font-black text-[8px] uppercase tracking-[0.2em] shadow-lg flex items-center gap-1.5 backdrop-blur-md">
                  <Crown className="w-2.5 h-2.5" />
                  Elite
                </div>
              )}
              <div className="w-fit bg-white/20 backdrop-blur-xl text-white px-3 py-1 rounded-xl font-black text-[8px] uppercase tracking-[0.2em] border border-white/20">
                {category || 'Experience'}
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 flex-1 flex flex-col">
          <div className="mb-6 flex-1">
            <h3 className="text-xl font-display font-black text-slate-900 dark:text-white group-hover:text-indigo-600 transition-colors uppercase italic leading-[1.1] tracking-tighter mb-4 line-clamp-2">
              {title}
            </h3>
            
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center border border-slate-100 dark:border-slate-800 group-hover:border-indigo-200 transition-colors">
                  <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[7px] font-black text-slate-400 uppercase tracking-widest leading-none mb-0.5">Event Date</span>
                  <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">{date}</span>
                </div>
              </div>

              {location && (
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center border border-slate-100 dark:border-slate-800 group-hover:border-indigo-200 transition-colors">
                    <MapPin className="h-3.5 w-3.5 text-indigo-500" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[7px] font-black text-slate-400 uppercase tracking-widest leading-none mb-0.5">Location</span>
                    <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider truncate">{location}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-auto pt-6 border-t border-slate-50 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/30 -mx-6 -mb-6 p-6 rounded-b-[2.5rem]">
            <div className="flex flex-col">
               <span className="text-[8px] font-black text-slate-400 uppercase tracking-[0.2em] leading-none mb-1.5">Secure Entry</span>
               <span className="text-lg font-black text-slate-900 dark:text-white uppercase italic tracking-tighter">
                 {typeof price === 'number' ? formatCurrency(price) : price || 'Complimentary'}
               </span>
            </div>
            <div className="w-12 h-12 bg-white dark:bg-slate-900 shadow-lg border border-slate-100 dark:border-slate-800 rounded-2xl flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600 transition-all duration-300">
               <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
