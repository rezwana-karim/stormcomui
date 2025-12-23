"use client";

import * as React from "react";
import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { 
  IconSend, 
  IconRobot, 
  IconUser, 
  IconAlertCircle,
  IconLoader2,
  IconSparkles,
  IconTrash,
  IconPhoto,
  IconMessageCircle,
  IconDownload,
} from "@tabler/icons-react";
import { toast } from "sonner";
import Image from "next/image";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  type?: "text" | "image";
  imageUrl?: string;
  imagePrompt?: string;
}

interface AIStatus {
  configured: boolean;
  available: boolean;
  endpoint: string;
  defaultModel: string;
}

interface ImageStatus {
  configured: boolean;
  available: boolean;
  supportedSizes?: string[];
  supportedQualities?: string[];
}

export function AIAssistantClient() {
  const [activeTab, setActiveTab] = useState<"chat" | "image">("chat");
  
  // Chat state
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatStatus, setChatStatus] = useState<AIStatus | null>(null);
  
  // Image state
  const [imagePrompt, setImagePrompt] = useState("");
  const [isImageLoading, setIsImageLoading] = useState(false);
  const [imageStatus, setImageStatus] = useState<ImageStatus | null>(null);
  const [imageSize, setImageSize] = useState<string>("1024x1024");
  const [imageQuality, setImageQuality] = useState<string>("standard");
  const [generatedImages, setGeneratedImages] = useState<Message[]>([]);
  
  const [isCheckingStatus, setIsCheckingStatus] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Check AI service status on mount
  useEffect(() => {
    checkStatus();
  }, []);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, generatedImages]);

  const checkStatus = async () => {
    try {
      setIsCheckingStatus(true);
      
      // Check chat status
      const chatResponse = await fetch("/api/ai/chat");
      if (chatResponse.ok) {
        const chatData = await chatResponse.json();
        setChatStatus(chatData);
      }
      
      // Check image generation status
      const imageResponse = await fetch("/api/ai/image");
      if (imageResponse.ok) {
        const imageData = await imageResponse.json();
        setImageStatus(imageData);
      }
    } catch (error) {
      console.error("Failed to check AI status:", error);
      toast.error("Failed to check AI service status");
    } finally {
      setIsCheckingStatus(false);
    }
  };

  const sendChatMessage = async () => {
    if (!chatInput.trim() || isChatLoading) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: chatInput.trim(),
      timestamp: new Date(),
      type: "text",
    };

    setMessages((prev) => [...prev, userMessage]);
    setChatInput("");
    setIsChatLoading(true);

    try {
      // Build conversation history for context
      const conversationHistory = messages
        .filter(msg => msg.type === "text")
        .map(msg => ({
          role: msg.role,
          content: msg.content,
        }));

      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userMessage.content,
          conversationHistory,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to get AI response");
      }

      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.message,
        timestamp: new Date(),
        type: "text",
      };

      setMessages((prev) => [...prev, assistantMessage]);
      
      if (data.usage) {
        console.log("Token usage:", data.usage);
      }
    } catch (error) {
      console.error("Error sending message:", error);
      toast.error(error instanceof Error ? error.message : "Failed to send message");
      
      // Remove the user message if there was an error
      setMessages((prev) => prev.filter((msg) => msg.id !== userMessage.id));
    } finally {
      setIsChatLoading(false);
    }
  };

  const generateImage = async () => {
    if (!imagePrompt.trim() || isImageLoading) return;

    const promptMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: imagePrompt.trim(),
      timestamp: new Date(),
      type: "text",
      imagePrompt: imagePrompt.trim(),
    };

    setGeneratedImages((prev) => [...prev, promptMessage]);
    setIsImageLoading(true);

    try {
      const response = await fetch("/api/ai/image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: imagePrompt.trim(),
          size: imageSize,
          quality: imageQuality,
          n: 1,
        }),
      });

      const data = await response.json();

      // Check if this is the "not implemented" response
      if (response.status === 501) {
        // Show informational message about image generation not being available
        const infoMessage: Message = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: `${data.message}\n\n"${data.description}"\n\n${data.note}`,
          timestamp: new Date(),
          type: "text",
        };
        
        setGeneratedImages((prev) => [...prev, infoMessage]);
        toast.info("Image generation requires additional setup");
        setImagePrompt(""); // Clear prompt
        return;
      }

      if (!response.ok) {
        throw new Error(data.error || "Failed to generate image");
      }

      if (data.images && data.images.length > 0) {
        const imageMessage: Message = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.images[0].revised_prompt || imagePrompt,
          timestamp: new Date(),
          type: "image",
          imageUrl: data.images[0].url,
          imagePrompt: imagePrompt.trim(),
        };

        setGeneratedImages((prev) => [...prev, imageMessage]);
        toast.success("Image generated successfully!");
        setImagePrompt(""); // Clear prompt after successful generation
      }
    } catch (error) {
      console.error("Error generating image:", error);
      toast.error(error instanceof Error ? error.message : "Failed to generate image");
      
      // Remove the prompt message if there was an error
      setGeneratedImages((prev) => prev.filter((msg) => msg.id !== promptMessage.id));
    } finally {
      setIsImageLoading(false);
    }
  };

  const handleChatKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendChatMessage();
    }
  };

  const handleImageKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      generateImage();
    }
  };

  const clearChat = () => {
    setMessages([]);
    toast.success("Chat conversation cleared");
  };

  const clearImages = () => {
    setGeneratedImages([]);
    toast.success("Image history cleared");
  };

  const downloadImage = (imageUrl: string, prompt: string) => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `ai-image-${prompt.slice(0, 30).replace(/\s+/g, '-')}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Image download started");
  };

  if (isCheckingStatus) {
    return (
      <div className="flex flex-col gap-4 p-6">
        <Skeleton className="h-[200px] w-full" />
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  if (!chatStatus?.configured && !imageStatus?.configured) {
    return (
      <div className="flex flex-col gap-4 p-6 max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconAlertCircle className="h-6 w-6 text-orange-500" />
              AI Assistant Not Configured
            </CardTitle>
            <CardDescription>
              GitHub Models integration requires configuration
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Alert>
              <IconAlertCircle className="h-4 w-4" />
              <AlertDescription>
                <div className="space-y-2">
                  <p>To use the AI Assistant, you need to:</p>
                  <ol className="list-decimal list-inside space-y-1 ml-4">
                    <li>
                      Generate a GitHub Personal Access Token (PAT) with access to GitHub Models
                    </li>
                    <li>
                      Add the token to your environment variables as <code className="px-1 py-0.5 bg-muted rounded">COPILOT_GITHUB_TOKEN</code>
                    </li>
                    <li>Restart the application</li>
                  </ol>
                  <p className="mt-4">
                    Learn more:{" "}
                    <a
                      href="https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary underline"
                    >
                      GitHub PAT Documentation
                    </a>
                  </p>
                </div>
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 p-6 max-w-6xl mx-auto h-[calc(100vh-8rem)]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <IconSparkles className="h-8 w-8 text-primary" />
            AI Assistant
          </h1>
          <p className="text-muted-foreground mt-1">
            Powered by GitHub Models - Chat & Image Generation
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "chat" | "image")} className="flex-1 flex flex-col">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="chat" className="flex items-center gap-2">
            <IconMessageCircle className="h-4 w-4" />
            Chat
          </TabsTrigger>
          <TabsTrigger value="image" className="flex items-center gap-2">
            <IconPhoto className="h-4 w-4" />
            Image Generation
          </TabsTrigger>
        </TabsList>

        <TabsContent value="chat" className="flex-1 flex flex-col mt-4">
          <Card className="flex-1 flex flex-col overflow-hidden">
            <CardHeader className="border-b">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Chat Conversation</CardTitle>
                  <CardDescription>
                    Ask me anything about coding, concepts, or general knowledge
                  </CardDescription>
                </div>
                {messages.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={clearChat}
                    className="gap-2"
                  >
                    <IconTrash className="h-4 w-4" />
                    Clear
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col p-0">
              <ScrollArea className="flex-1 p-4">
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center p-8">
                    <IconRobot className="h-16 w-16 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Start a Conversation</h3>
                    <p className="text-muted-foreground max-w-md">
                      Type your message below to get started. I can help you with coding questions,
                      explain concepts, or have a general conversation.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex gap-3 ${
                          message.role === "user" ? "justify-end" : "justify-start"
                        }`}
                      >
                        {message.role === "assistant" && (
                          <div className="flex-shrink-0">
                            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                              <IconRobot className="h-5 w-5 text-primary" />
                            </div>
                          </div>
                        )}
                        <div
                          className={`flex flex-col gap-1 max-w-[80%] ${
                            message.role === "user" ? "items-end" : "items-start"
                          }`}
                        >
                          <div
                            className={`rounded-lg px-4 py-2 ${
                              message.role === "user"
                                ? "bg-primary text-primary-foreground"
                                : "bg-muted"
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">{message.content}</p>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {message.timestamp.toLocaleTimeString()}
                          </span>
                        </div>
                        {message.role === "user" && (
                          <div className="flex-shrink-0">
                            <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center">
                              <IconUser className="h-5 w-5 text-primary-foreground" />
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                    {isChatLoading && (
                      <div className="flex gap-3 justify-start">
                        <div className="flex-shrink-0">
                          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                            <IconRobot className="h-5 w-5 text-primary" />
                          </div>
                        </div>
                        <div className="flex items-center gap-2 bg-muted rounded-lg px-4 py-2">
                          <IconLoader2 className="h-4 w-4 animate-spin" />
                          <span className="text-sm">Thinking...</span>
                        </div>
                      </div>
                    )}
                    <div ref={scrollRef} />
                  </div>
                )}
              </ScrollArea>

              <div className="border-t p-4">
                <div className="flex gap-2">
                  <Textarea
                    placeholder="Type your message... (Shift+Enter for new line)"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={handleChatKeyDown}
                    disabled={isChatLoading}
                    className="min-h-[60px] max-h-[200px] resize-none"
                    rows={2}
                  />
                  <Button
                    onClick={sendChatMessage}
                    disabled={!chatInput.trim() || isChatLoading}
                    size="icon"
                    className="h-[60px] w-[60px]"
                  >
                    {isChatLoading ? (
                      <IconLoader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <IconSend className="h-5 w-5" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Press Enter to send, Shift+Enter for new line
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="image" className="flex-1 flex flex-col mt-4">
          <Card className="flex-1 flex flex-col overflow-hidden">
            <CardHeader className="border-b">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Image Generation</CardTitle>
                  <CardDescription>
                    Generate images from text descriptions using AI
                  </CardDescription>
                </div>
                {generatedImages.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={clearImages}
                    className="gap-2"
                  >
                    <IconTrash className="h-4 w-4" />
                    Clear
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col p-0">
              <ScrollArea className="flex-1 p-4">
                {generatedImages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center p-8">
                    <IconPhoto className="h-16 w-16 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Generate Your First Image</h3>
                    <p className="text-muted-foreground max-w-md">
                      Describe what you want to see, and AI will create it for you. Be specific and creative!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {generatedImages.map((item) => (
                      <div key={item.id} className="space-y-3">
                        <div className="flex items-start gap-2">
                          <div className="flex-shrink-0">
                            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                              {item.type === "image" ? (
                                <IconRobot className="h-5 w-5 text-primary" />
                              ) : (
                                <IconUser className="h-5 w-5 text-primary" />
                              )}
                            </div>
                          </div>
                          <div className="flex-1">
                            <p className="text-sm text-muted-foreground mb-2">
                              <strong>{item.role === "user" ? "Prompt:" : "Generated:"}</strong> {item.content}
                            </p>
                            {item.type === "image" && item.imageUrl && (
                              <div className="relative rounded-lg overflow-hidden border bg-muted group">
                                <Image
                                  src={item.imageUrl}
                                  alt={item.content}
                                  width={512}
                                  height={512}
                                  className="w-full h-auto"
                                  unoptimized
                                />
                                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => downloadImage(item.imageUrl!, item.content)}
                                    className="gap-2"
                                  >
                                    <IconDownload className="h-4 w-4" />
                                    Download
                                  </Button>
                                </div>
                              </div>
                            )}
                            <span className="text-xs text-muted-foreground">
                              {item.timestamp.toLocaleTimeString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                    {isImageLoading && (
                      <div className="flex flex-col items-center justify-center p-8 gap-4">
                        <IconLoader2 className="h-12 w-12 animate-spin text-primary" />
                        <p className="text-sm text-muted-foreground">Generating your image...</p>
                      </div>
                    )}
                    <div ref={scrollRef} />
                  </div>
                )}
              </ScrollArea>

              <div className="border-t p-4 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="image-size">Image Size</Label>
                    <Select value={imageSize} onValueChange={setImageSize}>
                      <SelectTrigger id="image-size">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1024x1024">Square (1024x1024)</SelectItem>
                        <SelectItem value="1792x1024">Landscape (1792x1024)</SelectItem>
                        <SelectItem value="1024x1792">Portrait (1024x1792)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="image-quality">Quality</Label>
                    <Select value={imageQuality} onValueChange={setImageQuality}>
                      <SelectTrigger id="image-quality">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="standard">Standard</SelectItem>
                        <SelectItem value="hd">HD (Higher Quality)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Textarea
                    placeholder="Describe the image you want to generate... (Shift+Enter for new line)"
                    value={imagePrompt}
                    onChange={(e) => setImagePrompt(e.target.value)}
                    onKeyDown={handleImageKeyDown}
                    disabled={isImageLoading}
                    className="min-h-[60px] max-h-[200px] resize-none"
                    rows={2}
                  />
                  <Button
                    onClick={generateImage}
                    disabled={!imagePrompt.trim() || isImageLoading}
                    size="icon"
                    className="h-[60px] w-[60px]"
                  >
                    {isImageLoading ? (
                      <IconLoader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <IconPhoto className="h-5 w-5" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Press Enter to generate, Shift+Enter for new line
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
