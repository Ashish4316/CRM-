'use client';

import { useState } from 'react';
import Link from 'next/link';

type Step = 'audience' | 'channel' | 'message' | 'review';

export default function CampaignBuilderPage() {
  const [currentStep, setCurrentStep] = useState<Step>('audience');
  
  // Form State
  const [audienceId, setAudienceId] = useState<string>('');
  const [channel, setChannel] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLaunching, setIsLaunching] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Mock Data
  const audiences = [
    { id: '1', name: 'All Customers', count: 12450, desc: 'Every registered customer in the database.' },
    { id: '2', name: 'High Value', count: 850, desc: 'Customers with LTV > $500.' },
    { id: '3', name: 'Inactive (>90 days)', count: 3200, desc: 'Customers who have not purchased in the last 90 days.' },
  ];

  const channels = [
    { id: 'EMAIL', name: 'Email', icon: <MailIcon />, desc: 'Send a personalized HTML email.' },
    { id: 'SMS', name: 'SMS', icon: <SmartphoneIcon />, desc: 'Send a direct text message.' },
    { id: 'WHATSAPP', name: 'WhatsApp', icon: <MessageCircleIcon />, desc: 'Send rich media messages via WhatsApp.' },
  ];

  const handleGenerateAI = () => {
    setIsGenerating(true);
    setTimeout(() => {
      setMessage("Hi {{name}},\n\nWe noticed you've been away for a while. Come back and enjoy 20% off your next purchase with code WELCOMEBACK20.\n\nShop now: https://example.com/shop\n\nBest,\nThe Xeno Team");
      setIsGenerating(false);
    }, 1500);
  };

  const handleLaunch = () => {
    setIsLaunching(true);
    setTimeout(() => {
      setIsLaunching(false);
      setIsSuccess(true);
    }, 2000);
  };

  if (isSuccess) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] max-w-2xl mx-auto text-center space-y-6">
        <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-in zoom-in duration-500">
          <CheckIcon className="w-10 h-10" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight text-foreground">Campaign Launched!</h1>
        <p className="text-xl text-muted-foreground">
          Your campaign is now being processed. Messages are queued and will be dispatched to the selected audience shortly.
        </p>
        <div className="pt-8 flex gap-4 justify-center">
          <Link href="/campaigns" className="bg-primary text-primary-foreground px-6 py-3 rounded-md font-medium hover:bg-primary/90 transition-colors shadow-sm">
            View Campaigns
          </Link>
          <Link href="/" className="bg-background border px-6 py-3 rounded-md font-medium hover:bg-muted transition-colors shadow-sm">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto w-full flex flex-col gap-8 pb-12">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
          <Link href="/campaigns" className="hover:text-foreground hover:underline">Campaigns</Link>
          <span>/</span>
          <span>New Builder</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Create Campaign</h1>
        <p className="text-muted-foreground">Follow the steps below to craft and launch your next marketing campaign.</p>
      </div>

      {/* Progress Indicator */}
      <div className="flex items-center justify-between relative">
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-muted rounded-full -z-10"></div>
        <div className={`absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-primary rounded-full -z-10 transition-all duration-500`} 
             style={{ width: currentStep === 'audience' ? '0%' : currentStep === 'channel' ? '33%' : currentStep === 'message' ? '66%' : '100%' }}></div>
        
        <StepCircle step="audience" current={currentStep} label="Audience" number={1} />
        <StepCircle step="channel" current={currentStep} label="Channel" number={2} />
        <StepCircle step="message" current={currentStep} label="Message" number={3} />
        <StepCircle step="review" current={currentStep} label="Launch" number={4} />
      </div>

      {/* Step Content */}
      <div className="bg-card border rounded-xl shadow-sm overflow-hidden min-h-[400px] flex flex-col">
        <div className="p-8 flex-1">
          {/* STEP 1: AUDIENCE */}
          {currentStep === 'audience' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight mb-1">Select an Audience</h2>
                <p className="text-muted-foreground text-sm">Choose the segment of customers you want to target.</p>
              </div>
              <div className="grid gap-4">
                {audiences.map((aud) => (
                  <div 
                    key={aud.id}
                    onClick={() => setAudienceId(aud.id)}
                    className={`p-5 rounded-lg border-2 cursor-pointer transition-all ${
                      audienceId === aud.id ? 'border-primary bg-primary/5 shadow-sm' : 'border-border hover:border-primary/50 hover:bg-muted/50'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <h3 className="font-semibold">{aud.name}</h3>
                      <span className="text-sm font-medium bg-muted px-2 py-1 rounded">{aud.count.toLocaleString()} users</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{aud.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 2: CHANNEL */}
          {currentStep === 'channel' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight mb-1">Select a Channel</h2>
                <p className="text-muted-foreground text-sm">How would you like to reach your selected audience?</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {channels.map((ch) => (
                  <div 
                    key={ch.id}
                    onClick={() => setChannel(ch.id)}
                    className={`p-6 rounded-lg border-2 cursor-pointer transition-all flex flex-col items-center text-center gap-3 ${
                      channel === ch.id ? 'border-primary bg-primary/5 shadow-sm' : 'border-border hover:border-primary/50 hover:bg-muted/50'
                    }`}
                  >
                    <div className={`p-3 rounded-full ${channel === ch.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                      {ch.icon}
                    </div>
                    <h3 className="font-semibold">{ch.name}</h3>
                    <p className="text-xs text-muted-foreground">{ch.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 3: MESSAGE */}
          {currentStep === 'message' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300 flex flex-col h-full">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight mb-1">Craft your Message</h2>
                  <p className="text-muted-foreground text-sm">Write your campaign content or use AI to generate it.</p>
                </div>
                <button 
                  onClick={handleGenerateAI}
                  disabled={isGenerating}
                  className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white px-4 py-2 rounded-md font-medium text-sm flex items-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {isGenerating ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <SparklesIcon className="w-4 h-4" />}
                  {isGenerating ? 'Generating...' : 'Generate with AI'}
                </button>
              </div>
              
              <div className="flex-1 flex flex-col">
                <textarea 
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={`Write your ${channel || 'message'} content here...\n\nYou can use variables like {{name}}.`}
                  className="flex-1 w-full min-h-[250px] p-4 rounded-md border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none font-mono"
                />
              </div>
            </div>
          )}

          {/* STEP 4: REVIEW */}
          {currentStep === 'review' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-300">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight mb-1">Review & Launch</h2>
                <p className="text-muted-foreground text-sm">Verify your campaign details before sending.</p>
              </div>

              <div className="rounded-lg border divide-y bg-muted/10">
                <div className="p-4 grid grid-cols-3 gap-4">
                  <div className="text-sm font-medium text-muted-foreground">Audience</div>
                  <div className="col-span-2 font-medium">
                    {audiences.find(a => a.id === audienceId)?.name || 'None selected'}
                    <span className="text-muted-foreground ml-2 text-sm font-normal">
                      ({audiences.find(a => a.id === audienceId)?.count.toLocaleString()} users)
                    </span>
                  </div>
                </div>
                <div className="p-4 grid grid-cols-3 gap-4">
                  <div className="text-sm font-medium text-muted-foreground">Channel</div>
                  <div className="col-span-2 font-medium">
                    {channels.find(c => c.id === channel)?.name || 'None selected'}
                  </div>
                </div>
                <div className="p-4 grid grid-cols-3 gap-4">
                  <div className="text-sm font-medium text-muted-foreground">Message</div>
                  <div className="col-span-2 text-sm font-mono whitespace-pre-wrap bg-background border p-4 rounded-md">
                    {message || 'No message provided.'}
                  </div>
                </div>
              </div>

              <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg p-4 flex gap-3 text-amber-800 dark:text-amber-300">
                <AlertTriangleIcon className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-semibold mb-1">Final Confirmation</p>
                  <p>Once you click launch, this campaign will be queued for immediate dispatch to {audiences.find(a => a.id === audienceId)?.count.toLocaleString() || 0} users. This action cannot be undone.</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t bg-muted/20 flex justify-between items-center">
          <button 
            onClick={() => {
              if (currentStep === 'channel') setCurrentStep('audience');
              if (currentStep === 'message') setCurrentStep('channel');
              if (currentStep === 'review') setCurrentStep('message');
            }}
            disabled={currentStep === 'audience'}
            className="px-4 py-2 border rounded-md font-medium hover:bg-muted transition-colors disabled:opacity-0"
          >
            Back
          </button>

          {currentStep === 'audience' && (
            <button 
              onClick={() => setCurrentStep('channel')}
              disabled={!audienceId}
              className="bg-primary text-primary-foreground px-6 py-2 rounded-md font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              Continue to Channel
            </button>
          )}

          {currentStep === 'channel' && (
            <button 
              onClick={() => setCurrentStep('message')}
              disabled={!channel}
              className="bg-primary text-primary-foreground px-6 py-2 rounded-md font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              Continue to Message
            </button>
          )}

          {currentStep === 'message' && (
            <button 
              onClick={() => setCurrentStep('review')}
              disabled={!message.trim()}
              className="bg-primary text-primary-foreground px-6 py-2 rounded-md font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              Review Campaign
            </button>
          )}

          {currentStep === 'review' && (
            <button 
              onClick={handleLaunch}
              disabled={isLaunching}
              className="bg-primary text-primary-foreground px-8 py-2 rounded-md font-medium hover:bg-primary/90 transition-colors flex items-center gap-2 shadow-sm"
            >
              {isLaunching ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <SendIcon className="w-4 h-4" />}
              Launch Campaign
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// Helpers & Icons

function StepCircle({ step, current, label, number }: { step: Step, current: Step, label: string, number: number }) {
  const isPast = 
    (current === 'channel' && step === 'audience') ||
    (current === 'message' && (step === 'audience' || step === 'channel')) ||
    (current === 'review' && step !== 'review');
  
  const isActive = current === step;

  return (
    <div className="flex flex-col items-center gap-2 relative z-10 bg-background px-2">
      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold border-2 transition-colors duration-300 ${
        isActive ? 'border-primary bg-primary text-primary-foreground scale-110 shadow-sm' : 
        isPast ? 'border-primary bg-primary text-primary-foreground' : 
        'border-muted bg-background text-muted-foreground'
      }`}>
        {isPast ? <CheckIcon className="w-5 h-5" /> : number}
      </div>
      <span className={`text-xs font-semibold ${isActive ? 'text-primary' : isPast ? 'text-foreground' : 'text-muted-foreground'}`}>
        {label}
      </span>
    </div>
  );
}

function CheckIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function MailIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6" {...props}>
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function SmartphoneIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6" {...props}>
      <rect width="14" height="20" x="5" y="2" rx="2" ry="2" />
      <path d="M12 18h.01" />
    </svg>
  );
}

function MessageCircleIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6" {...props}>
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
    </svg>
  );
}

function SparklesIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
      <path d="M5 3v4" />
      <path d="M19 17v4" />
      <path d="M3 5h4" />
      <path d="M17 19h4" />
    </svg>
  );
}

function SendIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}

function AlertTriangleIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}
